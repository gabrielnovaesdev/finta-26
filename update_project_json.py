import json
import re

from pathlib import Path

project_path = Path(__file__).resolve().parent / "Finta 26" / "project.json"

with open(project_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Strip comments if any
content_clean = re.sub(r"/\*.*?\*/", "", content, flags=re.DOTALL)
data = json.loads(content_clean)

# Define categories details including split hair front and back
CATEGORIES = [
    { 'id': 'wings', 'folder': 'wings', 'prefix': 'wings' },
    { 'id': 'body', 'folder': 'body', 'prefix': 'body' },
    { 'id': 'hair_back', 'folder': 'hair', 'prefix': 'hair_back' },
    { 'id': 'hair_front', 'folder': 'hair', 'prefix': 'hair_front' },
    { 'id': 'eyes', 'folder': 'eyes', 'prefix': 'eyes' },
    { 'id': 'mouth', 'folder': 'mouth', 'prefix': 'mouth' },
    { 'id': 'clothes', 'folder': 'clothes', 'prefix': 'clothes' },
    { 'id': 'shoes', 'folder': 'shoes', 'prefix': 'shoes' },
    { 'id': 'hats', 'folder': 'hats', 'prefix': 'hat' },
    { 'id': 'accessories', 'folder': 'accessories', 'prefix': 'accessory' }
]

VIEWS = ['front', 'side', 'back']

# Rebuild resources list
static_resources = [
    {
        "alwaysLoaded": False,
        "file": "assets/logo/logo_finta.png",
        "kind": "image",
        "metadata": "",
        "name": "logo_finta"
    },
    {
        "alwaysLoaded": False,
        "file": "assets/backgrounds/space_bg.png",
        "kind": "image",
        "metadata": "",
        "name": "space_bg"
    },
    {
        "alwaysLoaded": False,
        "file": "assets/sfx/click.wav",
        "kind": "audio",
        "metadata": "",
        "name": "click"
    },
    {
        "alwaysLoaded": False,
        "file": "assets/sfx/success.wav",
        "kind": "audio",
        "metadata": "",
        "name": "success"
    },
    {
        "alwaysLoaded": False,
        "file": "assets/sfx/random.wav",
        "kind": "audio",
        "metadata": "",
        "name": "random"
    },
    {
        "alwaysLoaded": False,
        "file": "assets/sfx/reset.wav",
        "kind": "audio",
        "metadata": "",
        "name": "reset"
    }
]

new_resources = list(static_resources)

# Generate resource entries for all 10 items
for cat in CATEGORIES:
    for i in range(1, 11):
        for view in VIEWS:
            sprite_name = f"{cat['prefix']}_{i}_{view}"
            file_path = f"assets/sprites/{cat['folder']}/{sprite_name}.png"
            new_resources.append({
                "alwaysLoaded": False,
                "file": file_path,
                "kind": "image",
                "metadata": "",
                "name": sprite_name
            })

data["resources"]["resources"] = new_resources

# Update variables
variables_to_set = {
    "PlayerName": "HERO",
    "SelectedWings": "1",
    "SelectedBody": "1",
    "SelectedHair": "1",
    "SelectedHairColor": "255;255;255",
    "SelectedEyes": "1",
    "SelectedMouth": "1",
    "SelectedClothes": "1",
    "SelectedShoes": "1",
    "SelectedHat": "1",
    "SelectedAccessory": "1",
    "SelectedView": "front"
}

new_variables = []
for name, val in variables_to_set.items():
    new_variables.append({ "name": name, "value": val })
data["variables"] = new_variables

# Object name to prefix mapping
OBJECT_PREFIXES = {
    "AvatarWings": "wings",
    "AvatarBody": "body",
    "AvatarHairBack": "hair_back",
    "AvatarHairFront": "hair_front",
    "AvatarEyes": "eyes",
    "AvatarMouth": "mouth",
    "AvatarClothes": "clothes",
    "AvatarShoes": "shoes",
    "AvatarHat": "hat",
    "AvatarAccessory": "accessory"
}

creator_layout = None
for layout in data["layouts"]:
    if layout["name"] == "Creator":
        creator_layout = layout
        break

def generate_sprites_array(prefix):
    sprites = []
    for i in range(1, 11):
        for view in VIEWS:
            sprite_name = f"{prefix}_{i}_{view}"
            sprites.append({
                "hasCustomCollisionMask": False,
                "image": sprite_name,
                "points": [],
                "originPoint": { "name": "origine", "x": 128, "y": 128 },
                "centerPoint": { "automatic": True },
                "customCollisionMask": []
            })
    return sprites

if creator_layout:
    new_objects = []
    has_hair_split = False
    
    # Check if AvatarHairBack and AvatarHairFront already exist in layout
    existing_obj_names = [o["name"] for o in creator_layout["objects"]]
    if "AvatarHairBack" in existing_obj_names or "AvatarHairFront" in existing_obj_names:
        has_hair_split = True

    for obj in creator_layout["objects"]:
        name = obj["name"]
        
        if name in OBJECT_PREFIXES:
            # Update animation sprites for all existing standard sprite objects
            prefix = OBJECT_PREFIXES[name]
            obj["animations"][0]["directions"][0]["sprites"] = generate_sprites_array(prefix)
            new_objects.append(obj)
            
        elif name == "AvatarHair" and not has_hair_split:
            # If we see the old AvatarHair and it hasn't been split yet, split it now
            sprites_back = generate_sprites_array("hair_back")
            obj_back = {
                "name": "AvatarHairBack",
                "type": "Sprite",
                "variables": [],
                "behaviors": [],
                "animations": [
                    {
                        "name": "default",
                        "useMultipleDirections": False,
                        "directions": [
                            {
                                "looping": False,
                                "timeBetweenFrames": 1,
                                "sprites": sprites_back
                            }
                        ]
                    }
                ]
            }
            new_objects.append(obj_back)

            sprites_front = generate_sprites_array("hair_front")
            obj_front = {
                "name": "AvatarHairFront",
                "type": "Sprite",
                "variables": [],
                "behaviors": [],
                "animations": [
                    {
                        "name": "default",
                        "useMultipleDirections": False,
                        "directions": [
                            {
                                "looping": False,
                                "timeBetweenFrames": 1,
                                "sprites": sprites_front
                            }
                        ]
                    }
                ]
            }
            new_objects.append(obj_front)
        else:
            # Keep other objects (UI buttons, backgrounds, etc.) unchanged
            new_objects.append(obj)
            
    creator_layout["objects"] = new_objects

# Write back project.json
with open(project_path, 'w', encoding='utf-8') as f:
    json.dump(data, f, indent=2, ensure_ascii=False)

print("project.json successfully updated for World Cup 2026 Edition (10 items)!")
