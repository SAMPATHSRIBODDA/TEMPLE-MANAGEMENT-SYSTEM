import os
from PIL import Image

src_path = "C:/TMS(TUNI)/APPS/MOBILE-APP/assets/TIRTHA Temple Emblem Logo.png"
assets_dir = "C:/TMS(TUNI)/APPS/MOBILE-APP/assets"
res_dir = "C:/TMS(TUNI)/APPS/MOBILE-APP/android/app/src/main/res"

im = Image.open(src_path).convert("RGBA")

# 1. Generate icon.png (1024x1024)
icon_1024 = im.resize((1024, 1024), Image.Resampling.LANCZOS)
icon_1024.save(os.path.join(assets_dir, "icon.png"), "PNG", optimize=True)

# 2. Generate splash-icon.png (512x512)
splash_512 = im.resize((512, 512), Image.Resampling.LANCZOS)
splash_512.save(os.path.join(assets_dir, "splash-icon.png"), "PNG", optimize=True)

# 3. Generate android-icon-foreground.png (432x432 with 18% safe-zone margin)
fg_canvas = Image.new("RGBA", (432, 432), (0, 0, 0, 0))
# Inner emblem size 300x300 centered in 432x432
inner_emblem = im.resize((300, 300), Image.Resampling.LANCZOS)
fg_canvas.paste(inner_emblem, ((432 - 300) // 2, (432 - 300) // 2))
fg_canvas.save(os.path.join(assets_dir, "android-icon-foreground.png"), "PNG", optimize=True)

# 4. Generate android-icon-background.png (432x432 dark/black matching emblem background)
bg_color = (1, 0, 0, 255) # matches top-left pixel
bg_canvas = Image.new("RGBA", (432, 432), bg_color)
bg_canvas.save(os.path.join(assets_dir, "android-icon-background.png"), "PNG", optimize=True)

# 5. Generate Android Native Mipmaps
mipmaps = {
    "mipmap-mdpi": (48, 108),
    "mipmap-hdpi": (72, 162),
    "mipmap-xhdpi": (96, 216),
    "mipmap-xxhdpi": (144, 324),
    "mipmap-xxxhdpi": (192, 432),
}

for folder, (legacy_size, adaptive_size) in mipmaps.items():
    folder_path = os.path.join(res_dir, folder)
    os.makedirs(folder_path, exist_ok=True)
    
    # Legacy ic_launcher.png
    legacy_im = im.resize((legacy_size, legacy_size), Image.Resampling.LANCZOS)
    legacy_im.save(os.path.join(folder_path, "ic_launcher.png"), "PNG", optimize=True)
    legacy_im.save(os.path.join(folder_path, "ic_launcher_round.png"), "PNG", optimize=True)
    
    # Adaptive foreground
    fg_mip = Image.new("RGBA", (adaptive_size, adaptive_size), (0, 0, 0, 0))
    emblem_mip_size = int(adaptive_size * 0.70)
    resized_emblem = im.resize((emblem_mip_size, emblem_mip_size), Image.Resampling.LANCZOS)
    offset = (adaptive_size - emblem_mip_size) // 2
    fg_mip.paste(resized_emblem, (offset, offset))
    fg_mip.save(os.path.join(folder_path, "ic_launcher_foreground.png"), "PNG", optimize=True)
    
    # Adaptive background
    bg_mip = Image.new("RGBA", (adaptive_size, adaptive_size), bg_color)
    bg_mip.save(os.path.join(folder_path, "ic_launcher_background.png"), "PNG", optimize=True)

print("Successfully generated all app icons and mipmaps from TIRTHA Temple Emblem Logo.png!")
