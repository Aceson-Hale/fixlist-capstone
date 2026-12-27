import { v2 as cloudinary } from 'cloudinary';

// Photos are kept on Cloudinary, because Render deletes saved files whenever the
// server restarts. This is the only file that knows about Cloudinary.
const FOLDER = 'fixlist-capstone';

function connect() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new Error('The CLOUDINARY_ settings are missing');
  }
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
}

// Stores a job's photo and returns its web address. Each job has one photo,
// named after the job, so a new one replaces the old one.
export async function savePhoto(jobId, buffer) {
  connect();
  const options = {
    folder: FOLDER,
    public_id: jobId,
    overwrite: true,
    invalidate: true,
    resource_type: 'image',
    allowed_formats: ['png', 'jpg', 'webp'],
    timeout: 30000,
  };
  const result = await new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(options, (err, uploaded) => (err ? reject(err) : resolve(uploaded)))
      .end(buffer);
  });
  return result.secure_url;
}

export async function deletePhoto(jobId) {
  connect();
  await cloudinary.uploader.destroy(`${FOLDER}/${jobId}`, { invalidate: true });
}
