const sharp = require('sharp');

/**
 * Calculates the exact X and Y coordinates for the text overlay.
 */
function calculateCoordinates(imgWidth, imgHeight, textWidth, textHeight, placement, padding = 40) {
    let x = padding;
    let y = padding;

    switch (placement) {
        case 'top-left':
            x = padding;
            y = padding + textHeight;
            break;
        case 'top-center':
            x = (imgWidth / 2) - (textWidth / 2);
            y = padding + textHeight;
            break;
        case 'top-right':
            x = imgWidth - textWidth - padding;
            y = padding + textHeight;
            break;
        case 'bottom-left':
            x = padding;
            y = imgHeight - padding;
            break;
        case 'bottom-center':
            x = (imgWidth / 2) - (textWidth / 2);
            y = imgHeight - padding;
            break;
        case 'bottom-right':
            x = imgWidth - textWidth - padding;
            y = imgHeight - padding;
            break;
        default:
            x = (imgWidth / 2) - (textWidth / 2);
            y = imgHeight - padding;
    }

    return { x, y };
}

/**
 * Processes a single image using the Two-Step Buffer method to prevent dimension crashes.
 */
async function processImage(inputBuffer, outputPath, caption, placement, font = 'Arial') {
    
    // ==========================================
    // STEP 1: Normalize the Image First
    // ==========================================
    // We apply the rotation and resize BEFORE doing any math.
    // This physically stands the image upright and makes it manageable.
    const normalizedBuffer = await sharp(inputBuffer)
        .rotate() // Auto-rotates perfectly based on camera EXIF data
        .resize({ width: 1920, withoutEnlargement: true }) // Downscales massive images for speed
        .withMetadata() // Preserves GPS and camera data
        .toBuffer();

    // ==========================================
    // STEP 2: Measure & Composite
    // ==========================================
    // Now we load that perfectly upright, resized image
    const image = sharp(normalizedBuffer);
    const metadata = await image.metadata();
    
    // These dimensions are now 100% guaranteed to match the image exactly
    const imgWidth = metadata.width;
    const imgHeight = metadata.height;

    // Calculate dynamic font size and placement
    const fontSize = Math.max(24, Math.round(imgWidth * 0.04));
    const textWidth = caption.length * (fontSize * 0.6); 
    const textHeight = fontSize;
    const { x, y } = calculateCoordinates(imgWidth, imgHeight, textWidth, textHeight, placement);

    // Build the SVG
    const svgOverlay = `
    <svg width="${imgWidth}" height="${imgHeight}">
      <text x="${x + 3}" y="${y + 3}" font-family="${font}, sans-serif" font-size="${fontSize}px" font-weight="bold" fill="#000000" opacity="0.8">${caption}</text>
      
      <text x="${x}" y="${y}" font-family="${font}, sans-serif" font-size="${fontSize}px" font-weight="bold" fill="#ffffff">${caption}</text>
    </svg>`;

    // Paste the text and save to the hard drive
    await image
        .composite([{ input: Buffer.from(svgOverlay), blend: 'over' }])
        .jpeg({ quality: 90, mozjpeg: true }) 
        .withMetadata() // Ensures the final saved file still has EXIF data
        .toFile(outputPath);
}

module.exports = { processImage };