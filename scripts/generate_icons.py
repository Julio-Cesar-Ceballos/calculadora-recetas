from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
PUBLIC_ICONS = ROOT / "public" / "icons"
ASSETS = ROOT / "assets"

TOP_COLOR = (124, 58, 237)
BOTTOM_COLOR = (14, 165, 233)
DARK_TOP = (17, 26, 48)
DARK_BOTTOM = (11, 16, 32)
WHITE = (255, 255, 255)
PURPLE = (124, 58, 237)
SLATE = (203, 213, 225)


def vertical_gradient(size: int, top: tuple[int, int, int], bottom: tuple[int, int, int]) -> Image.Image:
    gradient = Image.new("RGB", (2, size))
    for y in range(size):
        ratio = y / max(size - 1, 1)
        color = tuple(round(top[i] + (bottom[i] - top[i]) * ratio) for i in range(3))
        gradient.putpixel((0, y), color)
        gradient.putpixel((1, y), color)
    return gradient.resize((size, size))


def rounded_mask(size: int, radius_ratio: float = 0.22) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    radius = round(size * radius_ratio)
    draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    return mask


def draw_calculator(draw: ImageDraw.ImageDraw, box: tuple[int, int, int, int]) -> None:
    x0, y0, x1, y1 = box
    width = x1 - x0
    height = y1 - y0
    radius = round(min(width, height) * 0.18)

    draw.rounded_rectangle(box, radius=radius, fill=WHITE)

    display_height = round(height * 0.24)
    display_box = (x0 + width * 0.12, y0 + height * 0.11, x1 - width * 0.12, y0 + height * 0.11 + display_height)
    draw.rounded_rectangle(display_box, radius=round(display_height * 0.28), fill=PURPLE)

    grid_top = y0 + height * 0.42
    grid_bottom = y1 - height * 0.1
    cols = 3
    rows = 2
    gap_x = width * 0.08
    gap_y = (grid_bottom - grid_top) * 0.28
    cell_w = (width - gap_x * (cols + 1)) / cols
    cell_h = (grid_bottom - grid_top - gap_y * (rows - 1)) / rows

    for row in range(rows):
        for col in range(cols):
            left = x0 + gap_x + col * (cell_w + gap_x)
            top = grid_top + row * (cell_h + gap_y)
            right = left + cell_w
            bottom = top + cell_h
            color = SLATE if (row, col) != (1, 2) else (14, 165, 233)
            draw.rounded_rectangle((left, top, right, bottom), radius=round(cell_h * 0.28), fill=color)


def make_icon(path: Path, size: int, maskable: bool = False) -> None:
    image = vertical_gradient(size, TOP_COLOR, BOTTOM_COLOR)
    if maskable:
        logo_size = round(size * 0.62)
    else:
        mask = rounded_mask(size)
        image.putalpha(mask)
        logo_size = round(size * 0.7)

    left = (size - logo_size) // 2
    top = (size - logo_size) // 2
    draw = ImageDraw.Draw(image)
    draw_calculator(draw, (left, top, left + logo_size, top + logo_size))
    image.save(path, format="PNG", optimize=True)


def make_apple_icon(path: Path, size: int = 180) -> None:
    make_icon(path, size, maskable=True)


def make_android_source(path: Path, size: int = 1024) -> None:
    make_icon(path, size, maskable=True)


def make_splash(path: Path, size: int = 2732, dark: bool = False) -> None:
    top = DARK_TOP if dark else (17, 24, 39)
    bottom = DARK_BOTTOM if dark else (76, 29, 149)
    image = vertical_gradient(size, top, bottom)
    logo_size = round(size * 0.34)
    left = (size - logo_size) // 2
    top_pos = (size - logo_size) // 2 - round(size * 0.02)
    draw = ImageDraw.Draw(image)
    draw_calculator(draw, (left, top_pos, left + logo_size, top_pos + logo_size))
    image.save(path, format="PNG", optimize=True)


def main() -> None:
    PUBLIC_ICONS.mkdir(parents=True, exist_ok=True)
    ASSETS.mkdir(parents=True, exist_ok=True)

    make_icon(PUBLIC_ICONS / "icon-192.png", 192)
    make_icon(PUBLIC_ICONS / "icon-512.png", 512)
    make_icon(PUBLIC_ICONS / "maskable-192.png", 192, maskable=True)
    make_icon(PUBLIC_ICONS / "maskable-512.png", 512, maskable=True)
    make_apple_icon(PUBLIC_ICONS / "apple-touch-icon.png")

    make_android_source(ASSETS / "icon.png")
    make_splash(ASSETS / "splash.png", dark=False)
    make_splash(ASSETS / "splash-dark.png", dark=True)


if __name__ == "__main__":
    main()
