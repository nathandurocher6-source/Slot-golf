"""Package the game's own authored transforms and PNGs for its independent renderer."""
import base64
import json
from pathlib import Path
from shutil import copyfile
from xml.etree import ElementTree as ET

APP = Path(__file__).resolve().parents[1]
ANIMATIONS = APP.parents[2] / "artwork" / "animations"
DESTINATION = APP / "static" / "assets" / "birdie-breakout" / "authored-motion"


def number(node, key, default=0):
    return float(node.get(key, default))


def point(node, names, defaults):
    return [number(node, name, default) for name, default in zip(names, defaults)]


def tracks(animation):
    result = {}
    for obj in animation:
        properties = {}
        for prop in obj:
            keys = []
            for key in prop:
                if key.tag != "KeyFrameDouble":
                    raise ValueError(f"Unsupported property key: {key.tag}")
                sample = point(key, ("frame", "value"), (0, 0))
                interpolation = key.get("interpolationType", "hold")
                if interpolation == "cubic":
                    sample.append(point(key.find("CubicEaseInterpolator"), ("x1", "y1", "x2", "y2"), (.42, 0, .58, 1)))
                elif interpolation == "linear":
                    sample.append("linear")
                elif interpolation != "hold":
                    raise ValueError(f"Unknown interpolation: {interpolation}")
                keys.append(sample)
            properties[prop.get("property")] = keys
        result[obj.get("objectId")] = properties
    return result


def timeline(board, name):
    return board.find(f"LinearAnimation[@name='{name}']")


def transform(node):
    x, y, angle, sx, sy, u, v = point(
        node, ("x", "y", "rotation", "scaleX", "scaleY", "originX", "originY"), (0, 0, 0, 1, 1, .5, .5)
    )
    return {"x": x, "y": y, "rotation": angle, "scale": [sx, sy], "origin": [u, v]}


def image(node, assets, source):
    asset = assets[node.get("assetId")]
    src = source / asset.get("file")
    copyfile(src, DESTINATION / src.name)
    return {**transform(node), "file": src.name, "id": node.get("id")}


def mascot():
    project = ANIMATIONS / "practice-panic-golfer-v5"
    doc = ET.parse(project / "scene.rml").getroot()
    board = doc.find("Artboard")
    assets = {asset.get("id"): asset for asset in doc.findall("ImageAsset")}
    layers, masks = [], []

    def visit(parent, parent_id=None):
        for node in reversed(parent):
            id = node.get("id")
            if node.tag == "Shape" and node.find("PointsPath") is not None:
                masks.append({
                    "id": id, "parent": parent_id, **transform(node),
                    "points": [point(v, ("x", "y", "radius"), (0, 0, 0)) for v in node.find("PointsPath")],
                })
            if node.tag not in ("Node", "Image"):
                continue
            layer = {"id": id, "parent": parent_id, "name": node.get("name"), **transform(node)}
            if node.tag == "Image":
                layer.update(image(node, assets, project))
            clip = node.find("ClippingShape")
            if clip is not None:
                layer["clip"] = clip.get("sourceId")
            mesh = node.find("Mesh")
            if mesh is not None:
                layer["mesh"] = {
                    "positions": [v for vertex in mesh for v in point(vertex, ("x", "y"), (0, 0))],
                    "uvs": [v for vertex in mesh for v in point(vertex, ("u", "v"), (0, 0))],
                    "indices": list(base64.b64decode(mesh.get("triangleIndexBytes"))),
                    "ids": [vertex.get("id") for vertex in mesh],
                }
            layers.append(layer)
            if node.tag == "Node":
                visit(node, id)

    visit(board)
    animations = {}
    for name in ("IDLE_LIFE", "HIT_FINAL", "BLINK", "LOOK", "LOOK_BALL"):
        clip = timeline(board, name)
        animations[name] = {
            "fps": number(clip, "fps", 60), "duration": number(clip, "duration"), "tracks": tracks(clip)
        }
    return {"layers": layers, "masks": masks, "animations": animations}


def intro():
    project = ANIMATIONS / "beer-we-go-studio-intro"
    doc = ET.parse(project / "scene.rml").getroot()
    board = doc.find("Artboard")
    assets = {asset.get("id"): asset for asset in doc.findall("ImageAsset")}
    clip = timeline(board, "STUDIO_INTRO")
    parent = board.find("Node")
    art = []
    for node in reversed(parent.findall("Node")):
        layer = {"id": node.get("id"), **transform(node), "image": image(node.find("Image"), assets, project)}
        mask = node.find("ClippingShape")
        if mask is not None:
            shape = parent.find(f"Shape[@id='{mask.get('sourceId')}']")
            rect = shape.find("Rectangle")
            layer["mask"] = {
                "id": rect.get("id"), "x": number(shape, "x"), "y": number(shape, "y"),
                "width": number(rect, "width"), "height": number(rect, "height")
            }
        art.append(layer)
    return {
        "fps": number(clip, "fps", 60), "duration": number(clip, "duration"),
        "width": number(board, "width"), "height": number(board, "height"),
        "root": {"id": parent.get("id"), **transform(parent)},
        "layers": art, "tracks": tracks(clip),
        "background": "#" + board.find("./Shape/Fill/SolidColor").get("colorValue")[2:],
    }


if __name__ == "__main__":
    DESTINATION.mkdir(parents=True, exist_ok=True)
    for name, data in (("mascotMotion", mascot()), ("studioIntro", intro())):
        (APP / "src" / "game" / (name + ".json")).write_text(json.dumps(data, separators=(",", ":")) + "\n")
