import { google } from "googleapis";
import { Readable } from "stream";

type CachedThumb = {
  buffer: Buffer;
  contentType: string;
  ts: number;
};

const THUMB_CACHE_MAX = 300;
const THUMB_CACHE_TTL_MS = 10 * 60 * 1000; // 10 menit
const thumbCache = new Map<string, CachedThumb>();

let cachedOAuth2Client: InstanceType<typeof google.auth.OAuth2> | null = null;
let cachedCredKey = "";

/**
 * Returns a reused OAuth2 client so access tokens are cached across requests
 * instead of minting a brand new OAuth token for every thumbnail fetch.
 */
export function getDriveOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error("Missing Google Drive credentials in environment variables. Please check GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN.");
  }

  const key = `${clientId}:${refreshToken.slice(-8)}`;
  if (!cachedOAuth2Client || cachedCredKey !== key) {
    const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, "https://developers.google.com/oauthplayground");
    oauth2Client.setCredentials({ refresh_token: refreshToken });
    cachedOAuth2Client = oauth2Client;
    cachedCredKey = key;
  }

  return cachedOAuth2Client;
}

/**
 * Initializes and returns the Google Drive API client
 */
export function getDriveClient() {
  return google.drive({ version: "v3", auth: getDriveOAuth2Client() });
}

/**
 * Extract Google Drive fileId from standard Drive URLs.
 */
export function extractDriveFileId(url: string): string | null {
  const m1 = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m1) return m1[1];
  const m2 = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (m2) return m2[1];
  return null;
}

/**
 * Fetch a lightweight (~5-15 KB) thumbnail for a Google Drive file (images & PDFs)
 * using Drive's pre-generated thumbnailLink + in-memory LRU cache.
 * Falls back to full image bytes only if thumbnailLink is unavailable for an image.
 * Returns null if the file is non-image (e.g. PDF) with no generated thumbnail.
 */
export async function fetchDriveThumbnail(fileId: string): Promise<{ buffer: Buffer; contentType: string } | null> {
  const cached = thumbCache.get(fileId);
  if (cached && Date.now() - cached.ts < THUMB_CACHE_TTL_MS) {
    return { buffer: cached.buffer, contentType: cached.contentType };
  }

  const oauth2Client = getDriveOAuth2Client();
  const drive = google.drive({ version: "v3", auth: oauth2Client });

  const meta = await drive.files.get({
    fileId,
    fields: "mimeType, thumbnailLink",
    supportsAllDrives: true,
  });

  const mimeType = meta.data.mimeType || "application/octet-stream";
  const thumbnailLink = meta.data.thumbnailLink;

  let result: { buffer: Buffer; contentType: string } | null = null;

  if (thumbnailLink) {
    // Request a compact 240px thumbnail for fast scroll & crisp retina preview
    const compactUrl = thumbnailLink.replace(/=s\d+$/, "=s240");
    try {
      let resp = await fetch(compactUrl);
      if (!resp.ok) {
        const tokenRes = await oauth2Client.getAccessToken();
        if (tokenRes?.token) {
          resp = await fetch(compactUrl, {
            headers: { Authorization: `Bearer ${tokenRes.token}` },
          });
        }
      }
      if (resp.ok) {
        const ab = await resp.arrayBuffer();
        result = {
          buffer: Buffer.from(ab),
          contentType: resp.headers.get("content-type") || "image/jpeg",
        };
      }
    } catch {
      // Fallback below
    }
  }

  // Fallback for images when Drive hasn't generated thumbnailLink yet
  if (!result && mimeType.startsWith("image/")) {
    const res = await drive.files.get(
      { fileId, alt: "media", supportsAllDrives: true },
      { responseType: "arraybuffer" }
    );
    result = {
      buffer: Buffer.from(res.data as ArrayBuffer),
      contentType: mimeType,
    };
  }

  if (result) {
    if (thumbCache.size >= THUMB_CACHE_MAX) {
      const oldestKey = thumbCache.keys().next().value;
      if (oldestKey) thumbCache.delete(oldestKey);
    }
    thumbCache.set(fileId, { ...result, ts: Date.now() });
  }

  return result;
}

/**
 * Convert a Web File/Buffer to a Node.js Readable stream
 */
function bufferToStream(buffer: Buffer) {
  const stream = new Readable();
  stream.push(buffer);
  stream.push(null);
  return stream;
}

/**
 * Gets a folder by name within a parent folder. Returns the ID if found, null otherwise.
 */
async function getFolderByName(
  drive: ReturnType<typeof getDriveClient>,
  folderName: string,
  parentId: string
) {
  try {
    const res = await drive.files.list({
      // We search for folder MIME type, matching name, exact parent, and not in trash
      q: `mimeType='application/vnd.google-apps.folder' and name='${folderName.replace(
        /'/g,
        "\\'"
      )}' and '${parentId}' in parents and trashed=false`,
      fields: "files(id, name)",
      spaces: "drive",
    });

    if (res.data.files && res.data.files.length > 0) {
      return res.data.files[0].id;
    }
    return null;
  } catch (error) {
    console.error(`Error finding folder ${folderName}:`, error);
    throw error;
  }
}

/**
 * Creates a folder with the given name inside the parent folder. Returns the new folder ID.
 */
async function createFolder(
  drive: ReturnType<typeof getDriveClient>,
  folderName: string,
  parentId: string
) {
  try {
    const fileMetadata = {
      name: folderName,
      mimeType: "application/vnd.google-apps.folder",
      parents: [parentId],
    };

    const res = await drive.files.create({
      requestBody: fileMetadata,
      fields: "id",
    });

    return res.data.id;
  } catch (error) {
    console.error(`Error creating folder ${folderName}:`, error);
    throw error;
  }
}

/**
 * Gets an existing folder or creates it if it doesn't exist.
 */
export async function getOrCreateFolder(
  drive: ReturnType<typeof getDriveClient>,
  folderName: string,
  parentId: string
) {
  let folderId = await getFolderByName(drive, folderName, parentId);
  if (!folderId) {
    folderId = await createFolder(drive, folderName, parentId);
  }
  return folderId;
}

/**
 * Orchestrates the creation of the nested folder structure: Periode > Gelombang > Santri
 * Returns the leaf folder ID (Santri's folder).
 */
export async function ensureSantriFolder(
  periode: string,
  gelombang: string,
  santriName: string
) {
  const rootFolderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
  if (!rootFolderId) {
    throw new Error("GOOGLE_DRIVE_FOLDER_ID is not configured in .env");
  }

  const drive = getDriveClient();

  // 1. Periode folder (e.g. "2026-2027")
  const periodeFolderId = await getOrCreateFolder(drive, periode, rootFolderId);
  if (!periodeFolderId) throw new Error("Failed to create/get Periode folder");

  // 2. Gelombang folder (e.g. "Gelombang 1")
  const gelombangFolderId = await getOrCreateFolder(drive, gelombang, periodeFolderId);
  if (!gelombangFolderId) throw new Error("Failed to create/get Gelombang folder");

  // 3. Santri folder (e.g. "Ahmad Fulan")
  const santriFolderId = await getOrCreateFolder(drive, santriName, gelombangFolderId);
  if (!santriFolderId) throw new Error("Failed to create/get Santri folder");

  return santriFolderId;
}

/**
 * Uploads a file buffer to a specific Google Drive folder.
 * Returns the created file's ID and webViewLink.
 */
export async function uploadFileToDrive(
  fileBuffer: Buffer,
  fileName: string,
  mimeType: string,
  parentFolderId: string
) {
  const drive = getDriveClient();
  const fileMetadata = {
    name: fileName,
    parents: [parentFolderId],
  };
  const media = {
    mimeType,
    body: bufferToStream(fileBuffer),
  };

  try {
    const res = await drive.files.create({
      requestBody: fileMetadata,
      media: media,
      fields: "id, webViewLink, webContentLink",
    });

    return res.data;
  } catch (error) {
    console.error(`Error uploading file ${fileName}:`, error);
    throw error;
  }
}

/**
 * Deletes a file from Google Drive by its ID.
 */
export async function deleteFileFromDrive(fileId: string) {
  const drive = getDriveClient();
  try {
    await drive.files.delete({ fileId });
    return true;
  } catch (error) {
    console.error(`Error deleting file ${fileId}:`, error);
    throw error;
  }
}

/**
 * Moves a file to a new parent folder in Google Drive.
 * Removes existing parents and adds the new one.
 */
export async function moveFileToFolder(fileId: string, newParentFolderId: string) {
  const drive = getDriveClient();
  try {
    // Get current parents
    const file = await drive.files.get({ fileId, fields: "parents" });
    const previousParents = file.data.parents?.join(",") || "";

    await drive.files.update({
      fileId,
      addParents: newParentFolderId,
      removeParents: previousParents,
      fields: "id, parents",
    });
    return true;
  } catch (error) {
    console.error(`Error moving file ${fileId}:`, error);
    throw error;
  }
}
