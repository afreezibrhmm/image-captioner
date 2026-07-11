const express = require('express');
const multer = require('multer');
const path = require('path');
const { processImage } = require('./services/imageProcessor');

const app = express();
app.use(require('cors')());
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));
// Use memory storage for fast RAM processing
const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 } // Limit individual files to 50MB
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/processed', express.static('processed')); 

/**
 * Main Batch Upload Endpoint
 */
app.post('/api/upload', upload.array('photos'), async (req, res) => {
    try {
        const files = req.files;
        const caption = req.body.caption;
        const placement = req.body.placement; 
        const font = req.body.font || 'Arial';

        console.log(`Processing batch with font: ${font}`); // Helpful for debugging

        if (!files || files.length === 0) {
            return res.status(400).json({ error: 'No images were uploaded.' });
        }
        if (!caption) {
            return res.status(400).json({ error: 'Caption text is required.' });
        }

        const processedFiles = [];

        // Sequential processing loop
        for (const file of files) {
            const randomName = Math.round(Math.random() * 1E9); 
            const outputFilename = `captioned-${randomName}.jpg`;
            const outputPath = path.join(__dirname, 'processed', outputFilename);

            console.time(`Time taken for ${file.originalname}`); 

            await processImage(file.buffer, outputPath, caption, placement, font);

            console.timeEnd(`Time taken for ${file.originalname}`); 

            // NEW CODE (Cloud-friendly relative URL)
            processedFiles.push({
                originalName: file.originalname,
                url: `/processed/${outputFilename}` 
            });
        }

        res.json({
            message: 'Batch processing complete successfully.',
            images: processedFiles
        });

    } catch (error) {
        console.error('Server error during batch processing:', error);
        res.status(500).json({ error: 'An error occurred while processing your images.' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running smoothly on http://localhost:${PORT}`);
});