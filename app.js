const express = require('express');
const multer = require('multer');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(express.static(__dirname));

let issues = [];

const s3 = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const upload = multer({ storage: multer.memoryStorage() });

app.get('/api/issues', (req, res) => res.json(issues));

app.post('/api/issues', upload.single('image'), async (req, res) => {
  try {
    let imageUrl = null;
    if (req.file) {
      const filename = `${Date.now()}_${req.file.originalname}`;
      await s3.send(new PutObjectCommand({
        Bucket: process.env.S3_BUCKET_NAME || 'civicpulse-media-bucket',
        Key: `uploads/${filename}`,
        Body: req.file.buffer,
        ContentType: req.file.mimetype
      }));
      imageUrl = `https://${process.env.S3_BUCKET_NAME || 'civicpulse-media-bucket'}.s3.amazonaws.com/uploads/${filename}`;
    }

    const newIssue = {
      id: Date.now(),
      title: req.body.title,
      category: req.body.category,
      description: req.body.description,
      status: 'Pending',
      image_url: imageUrl
    };

    issues.push(newIssue);
    res.status(201).json(newIssue);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

const PORT = process.env.PORT || 80;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
