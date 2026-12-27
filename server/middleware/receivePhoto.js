import multer from 'multer';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

// Keeps the file in memory, so nothing is stored until we've checked it
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
}).single('image');

// Works out a photo's real type from its first bytes, because a file's name
// and claimed type can be faked.
function isAllowedPhoto(buffer) {
  const isPng = buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  const isJpg = buffer.subarray(0, 3).toString('hex') === 'ffd8ff';
  const isWebp =
    buffer.subarray(0, 4).toString('latin1') === 'RIFF' &&
    buffer.subarray(8, 12).toString('latin1') === 'WEBP';
  return isPng || isJpg || isWebp;
}

// Reads the photo into req.file.buffer, or answers 400 if anything is wrong with it
export function receivePhoto(req, res, next) {
  upload(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'That photo is too big. The limit is 5 MB.' });
    }
    if (err) return res.status(400).json({ error: 'The photo could not be read' });
    if (!req.file) return res.status(400).json({ error: 'Please choose a photo' });
    if (!isAllowedPhoto(req.file.buffer)) {
      return res.status(400).json({ error: 'Only PNG, JPG and WEBP photos are allowed' });
    }
    next();
  });
}
