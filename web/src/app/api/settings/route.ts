import { NextResponse } from "next/server";
import { defaultConfig } from "@/lib/defaults";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const setting = await prisma.setting.findUnique({ where: { id: 1 } });

  if (!setting) {
    return NextResponse.json(defaultConfig);
  }

  return NextResponse.json({
    company_name: setting.companyName ?? "",
    service_content: setting.serviceContent,
    minimum_wage: setting.minimumWage,
    show_amount: setting.showAmount,
    show_bank: setting.showBank,
    primary_color: setting.primaryColor,
    secondary_color: setting.secondaryColor,
    text_color: setting.textColor,
  });
}

export async function PUT(request: Request) {
  const body = await request.json();

  const payload = {
    companyName: String(body.company_name ?? ""),
    serviceContent: String(body.service_content ?? defaultConfig.service_content),
    minimumWage: Number(body.minimum_wage ?? defaultConfig.minimum_wage),
    showAmount: Boolean(body.show_amount ?? defaultConfig.show_amount),
    showBank: Boolean(body.show_bank ?? defaultConfig.show_bank),
    primaryColor: String(body.primary_color ?? defaultConfig.primary_color),
    secondaryColor: String(body.secondary_color ?? defaultConfig.secondary_color),
    textColor: String(body.text_color ?? defaultConfig.text_color),
  };

  const setting = await prisma.setting.upsert({
    where: { id: 1 },
    update: payload,
    create: { id: 1, ...payload },
  });

  return NextResponse.json({
    company_name: setting.companyName ?? "",
    service_content: setting.serviceContent,
    minimum_wage: setting.minimumWage,
    show_amount: setting.showAmount,
    show_bank: setting.showBank,
    primary_color: setting.primaryColor,
    secondary_color: setting.secondaryColor,
    text_color: setting.textColor,
  });
}
