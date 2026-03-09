import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const idRegex = /^[A-Z][12][0-9]{8}$/;

function validateImage(data: unknown) {
  if (typeof data !== "string") return false;
  return data.startsWith("data:image/") && data.length > 100;
}

export async function GET() {
  const rows = await prisma.submission.findMany({
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(rows);
}

export async function POST(request: Request) {
  const body = await request.json();

  if (!body.name || !body.idNumber || !body.phone || !body.permanentAddress) {
    return NextResponse.json({ message: "缺少必要欄位" }, { status: 400 });
  }

  if (!idRegex.test(String(body.idNumber))) {
    return NextResponse.json({ message: "身分證字號格式錯誤" }, { status: 400 });
  }

  if (!validateImage(body.idFrontImage) || !validateImage(body.idBackImage) || !validateImage(body.signatureImage)) {
    return NextResponse.json({ message: "圖片資料格式錯誤" }, { status: 400 });
  }

  const count = await prisma.submission.count();
  if (count >= 999) {
    return NextResponse.json({ message: "已達資料上限 999 筆" }, { status: 400 });
  }

  const created = await prisma.submission.create({
    data: {
      name: String(body.name),
      idNumber: String(body.idNumber),
      phone: String(body.phone),
      permanentAddress: String(body.permanentAddress),
      mailingAddress: String(body.mailingAddress || body.permanentAddress),
      bankName: body.bankName ? String(body.bankName) : null,
      branchName: body.branchName ? String(body.branchName) : null,
      accountNumber: body.accountNumber ? String(body.accountNumber) : null,
      accountHolder: body.accountHolder ? String(body.accountHolder) : null,
      totalAmount: Number(body.totalAmount ?? 0),
      incomeType: String(body.incomeType ?? "50"),
      taxDeduction: Number(body.taxDeduction ?? 0),
      healthInsurance: Number(body.healthInsurance ?? 0),
      netAmount: Number(body.netAmount ?? 0),
      status: "pending",
      passbookImage: validateImage(body.passbookImage) ? String(body.passbookImage) : null,
      idFrontImage: String(body.idFrontImage),
      idBackImage: String(body.idBackImage),
      signatureImage: String(body.signatureImage),
    },
  });

  return NextResponse.json(created, { status: 201 });
}
