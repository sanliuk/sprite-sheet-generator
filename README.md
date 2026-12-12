# sprite-sheet-generator

Browser-based sprite sheet generator with PNG export.

## How it works

### 1. Add your frames

![The app ready for images to be added](demo-screenshots/03-empty-start.png)

Drop images into **Frames** or choose them with **browse files**. PNG, JPEG, and WebP images are supported. Loaded images appear as reorderable thumbnails.

### 2. Arrange the sprite sheet

![Loaded frames arranged in a sprite sheet](demo-screenshots/01-loaded-and-arranged.png)

Click **Auto arrange** to suggest a grid and frame size based on the largest images. Adjust columns, rows, frame dimensions, padding, and margin to refine the preview. Drag thumbnails to change their order; use zoom and **Fit** to inspect the result.

### 3. Refine and export

![Layout settings and PNG export controls](demo-screenshots/02-layout-controls.png)

- Enable **Square frame** to keep frame width and height in sync.
- Enter arithmetic expressions such as `128*2` in numeric fields.
- Keep **Transparent background** enabled to preserve the PNG alpha channel.
- Click **Export PNG** to download the sprite sheet.

Undo and redo layout and frame changes with the toolbar or `Ctrl+Z` / `Ctrl+Y` (`Ctrl+Shift+Z` also redoes; use `Cmd` on macOS).
