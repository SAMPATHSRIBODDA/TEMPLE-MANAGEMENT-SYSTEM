import os
from PIL import Image

def optimize_images():
    base_dirs = [
        r'c:\TMS(TUNI)\APPS\MOBILE-APP\assets',
        r'c:\TMS(TUNI)\APPS\MOBILE-APP\src\assets'
    ]
    
    total_before = 0
    total_after = 0
    
    for base_dir in base_dirs:
        if not os.path.exists(base_dir):
            continue
            
        print(f"\nProcessing directory: {base_dir}")
        for root, dirs, files in os.walk(base_dir):
            for file in files:
                if not file.lower().endswith(('.png', '.jpg', '.jpeg')):
                    continue
                    
                filepath = os.path.join(root, file)
                size_before = os.path.getsize(filepath)
                total_before += size_before
                
                try:
                    with Image.open(filepath) as img:
                        orig_w, orig_h = img.size
                        
                        # If it is an action icon and oversized (e.g. 1024x1024 for a 40px icon)
                        if 'icons' in root and (orig_w > 256 or orig_h > 256):
                            # Resize to 256x256 (3x high-DPI quality)
                            img = img.resize((256, 256), Image.Resampling.LANCZOS)
                        
                        # Optimize PNG
                        if file.lower().endswith('.png'):
                            # If RGBA, check if alpha is fully opaque or needed
                            if img.mode == 'RGBA':
                                # Save optimized RGBA
                                img.save(filepath, 'PNG', optimize=True, compress_level=9)
                            elif img.mode == 'RGB':
                                # Convert to P (adaptive palette) if it doesn't degrade, or optimize RGB
                                img.save(filepath, 'PNG', optimize=True, compress_level=9)
                            else:
                                img.save(filepath, 'PNG', optimize=True, compress_level=9)
                        else:
                            img.save(filepath, quality=85, optimize=True)
                            
                        size_after = os.path.getsize(filepath)
                        total_after += size_after
                        saved_pct = ((size_before - size_after) / size_before) * 100
                        print(f"  {file:28} | {size_before/1024:6.1f} KB -> {size_after/1024:6.1f} KB ({saved_pct:4.1f}% saved)")
                except Exception as e:
                    print(f"  Error optimizing {file}: {e}")
                    total_after += size_before

    saved_mb = (total_before - total_after) / (1024 * 1024)
    print(f"\n==========================================")
    print(f"Total Before : {total_before / (1024*1024):.2f} MB")
    print(f"Total After  : {total_after / (1024*1024):.2f} MB")
    print(f"Total Saved  : {saved_mb:.2f} MB ({((total_before-total_after)/total_before)*100:.1f}%)")
    print(f"==========================================")

if __name__ == '__main__':
    optimize_images()
