"""Print the selective sky-blue grade as a 3D LUT for FFmpeg."""
from colorsys import hsv_to_rgb, rgb_to_hsv


def fade(low, high, value):
    u = min(1.0, max(0.0, (value - low) / (high - low)))
    return u * u * (3.0 - 2.0 * u)


def grade(red, green, blue):
    hue, saturation, value = rgb_to_hsv(red, green, blue)
    degrees = hue * 360
    weight = (
        fade(191, 200, degrees)
        * (1 - fade(214, 225, degrees))
        * fade(.12, .29, saturation)
        * (1 - fade(.55, .72, saturation))
        * fade(.61, .82, value)
    )
    return hsv_to_rgb(hue + weight * (8 / 360), saturation + weight * .075, value)


def main():
    size = 33
    print('TITLE "Microwave sky blue"')
    print(f"LUT_3D_SIZE {size}")
    for blue in range(size):
        for green in range(size):
            for red in range(size):
                rgb = grade(red / (size - 1), green / (size - 1), blue / (size - 1))
                print(" ".join(f"{channel:.6f}" for channel in rgb))


if __name__ == "__main__":
    main()
