import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getDriveClient, extractDriveFileId, fetchDriveThumbnail } from "@/lib/googleDrive";

export const dynamic = "force-dynamic";

const REDIRECT_HOSTS = new Set([
  "drive.google.com",
  "drive.usercontent.google.com",
  "res.cloudinary.com",
]);

/**
 * Proxy dokumen untuk Berkas Tambahan (PemberkasanSantri) di spreadsheet admin.
 * Mendukung ?thumb=1 (thumbnail ringan ~5-15 KB) dan ?download=1.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return new NextResponse("Unauthorized", { status: 401 });

    const { searchParams } = new URL(req.url);
    const recordId = searchParams.get("record") || "";
    const download = searchParams.get("download") === "1";
    const thumb = searchParams.get("thumb") === "1";
    if (!recordId) {
      return new NextResponse("Record tidak ditemukan", { status: 400 });
    }

    const resolvedParams = await params;
    const record = await prisma.pemberkasanSantri.findUnique({
      where: { id: recordId },
      select: { santriId: true, fileUrl: true },
    });

    if (!record || record.santriId !== resolvedParams.id || !record.fileUrl) {
      return new NextResponse("No dokumen", { status: 404 });
    }

    const fileId = extractDriveFileId(record.fileUrl);

    if (!fileId) {
      try {
        const target = new URL(record.fileUrl);
        if (target.protocol === "https:" && REDIRECT_HOSTS.has(target.hostname)) {
          return NextResponse.redirect(target.toString());
        }
      } catch {
        /* URL tidak valid -> 404 */
      }
      return new NextResponse("No dokumen", { status: 404 });
    }

    if (thumb && !download) {
      const thumbRes = await fetchDriveThumbnail(fileId);
      if (!thumbRes) {
        return new NextResponse("Thumbnail unavailable", { status: 415 });
      }
      return new NextResponse(new Uint8Array(thumbRes.buffer), {
        status: 200,
        headers: {
          "Content-Type": thumbRes.contentType,
          "Cache-Control": "private, max-age=86400",
        },
      });
    }

    const drive = getDriveClient();
    const meta = await drive.files.get({ fileId, fields: "mimeType, name", supportsAllDrives: true });
    const mimeType = meta.data.mimeType || "application/octet-stream";

    const res = await drive.files.get(
      { fileId, alt: "media", supportsAllDrives: true },
      { responseType: "arraybuffer" }
    );

    const buffer = Buffer.from(res.data as ArrayBuffer);

    if (download) {
      const rawName = (meta.data.name || "dokumen").replace(/["\r\n]/g, "");
      const safeName = rawName || "dokumen";
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "Content-Type": mimeType,
          "Content-Disposition": `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`,
          "Cache-Control": "no-store",
        },
      });
    }

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error: unknown) {
    console.error("Admin proxy missing pemberkasan file or error:", error instanceof Error ? error.message : error);
    return new NextResponse("Error loading dokumen", { status: 500 });
  }
}
