/* eslint-disable @next/next/no-img-element */
"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { defaultConfig, type AppConfig } from "@/lib/defaults";

type FormValues = {
  name: string;
  idNumber: string;
  phone: string;
  permanentAddress: string;
  mailingAddress: string;
  bankName: string;
  branchName: string;
  accountNumber: string;
  accountHolder: string;
  totalAmount: number;
  incomeType: string;
};

type FormImages = {
  passbookImage: string;
  idFrontImage: string;
  idBackImage: string;
  signatureImage: string;
};

type Submission = FormValues &
  FormImages & {
    id: string;
    taxDeduction: number;
    healthInsurance: number;
    netAmount: number;
    status: string;
    createdAt: string;
  };

const defaultFormValues: FormValues = {
  name: "",
  idNumber: "",
  phone: "",
  permanentAddress: "",
  mailingAddress: "",
  bankName: "",
  branchName: "",
  accountNumber: "",
  accountHolder: "",
  totalAmount: 0,
  incomeType: "50",
};

const emptyImages: FormImages = {
  passbookImage: "",
  idFrontImage: "",
  idBackImage: "",
  signatureImage: "",
};

export default function Home() {
  const [view, setView] = useState<"form" | "admin">("form");
  const [config, setConfig] = useState<AppConfig>(defaultConfig);
  const [formValues, setFormValues] = useState<FormValues>(defaultFormValues);
  const [formImages, setFormImages] = useState<FormImages>(emptyImages);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [sameAddress, setSameAddress] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailRecord, setDetailRecord] = useState<Submission | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef({ x: 0, y: 0 });

  const deductions = useMemo(() => {
    const amount = Number(formValues.totalAmount) || 0;
    const minWage = Number(config.minimum_wage || defaultConfig.minimum_wage);
    let tax = 0;
    let health = 0;
    let note = "";

    if (amount >= minWage) {
      tax = Math.round(amount * 0.1);
      health = Math.round(amount * 0.0211);
      note = `金額達基本工資門檻 (NT$ ${minWage.toLocaleString()})，需代扣所得稅及二代健保`;
    } else if (amount > 0) {
      note = `金額未達基本工資門檻 (NT$ ${minWage.toLocaleString()})，無需代扣`;
    }

    return { tax, health, net: amount - tax - health, note };
  }, [formValues.totalAmount, config.minimum_wage]);

  useEffect(() => {
    void Promise.all([loadSettings(), loadSubmissions()]);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const syncCanvasSize = () => {
      const previous = canvas.toDataURL("image/png");
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = 200;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (formImages.signatureImage || previous.length > 2000) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        };
        img.src = formImages.signatureImage || previous;
      }
    };

    const point = (event: MouseEvent | TouchEvent) => {
      const rect = canvas.getBoundingClientRect();
      const t = "touches" in event ? event.touches[0] : event;
      return { x: t.clientX - rect.left, y: t.clientY - rect.top };
    };

    const start = (event: MouseEvent | TouchEvent) => {
      drawingRef.current = true;
      lastPointRef.current = point(event);
      event.preventDefault();
    };

    const draw = (event: MouseEvent | TouchEvent) => {
      if (!drawingRef.current) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const p = point(event);
      ctx.beginPath();
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.stroke();
      lastPointRef.current = p;
      event.preventDefault();
    };

    const end = () => {
      drawingRef.current = false;
      setFormImages((prev) => ({ ...prev, signatureImage: canvas.toDataURL("image/png", 0.8) }));
    };

    syncCanvasSize();
    window.addEventListener("resize", syncCanvasSize);
    canvas.addEventListener("mousedown", start);
    canvas.addEventListener("mousemove", draw);
    canvas.addEventListener("mouseup", end);
    canvas.addEventListener("mouseleave", end);
    canvas.addEventListener("touchstart", start, { passive: false });
    canvas.addEventListener("touchmove", draw, { passive: false });
    canvas.addEventListener("touchend", end);

    return () => {
      window.removeEventListener("resize", syncCanvasSize);
      canvas.removeEventListener("mousedown", start);
      canvas.removeEventListener("mousemove", draw);
      canvas.removeEventListener("mouseup", end);
      canvas.removeEventListener("mouseleave", end);
      canvas.removeEventListener("touchstart", start);
      canvas.removeEventListener("touchmove", draw);
      canvas.removeEventListener("touchend", end);
    };
  }, [formImages.signatureImage]);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
  };

  const loadSettings = async () => {
    const response = await fetch("/api/settings");
    const data = (await response.json()) as AppConfig;
    setConfig({ ...defaultConfig, ...data });
  };

  const loadSubmissions = async () => {
    const response = await fetch("/api/submissions");
    const data = (await response.json()) as Submission[];
    setSubmissions(data);
  };

  const saveSettings = async () => {
    const response = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    });

    if (!response.ok) {
      showToast("設定儲存失敗", "error");
      return;
    }

    showToast("設定已儲存");
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setFormImages((prev) => ({ ...prev, signatureImage: "" }));
  };

  const compressImage = async (file: File, maxWidth = 900, quality = 0.6) => {
    const fileData = await file.arrayBuffer();
    const blob = new Blob([fileData]);
    const bitmap = await createImageBitmap(blob);
    const ratio = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
    const width = Math.round(bitmap.width * ratio);
    const height = Math.round(bitmap.height * ratio);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";
    ctx.drawImage(bitmap, 0, 0, width, height);

    return canvas.toDataURL("image/jpeg", quality);
  };

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
    key: keyof FormImages,
    addWatermark = false,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const compressed = await compressImage(file);
      if (!compressed) throw new Error("無法處理圖片");

      if (!addWatermark) {
        setFormImages((prev) => ({ ...prev, [key]: compressed }));
        return;
      }

      const img = new Image();
      img.src = compressed;
      await new Promise<void>((resolve) => {
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext("2d");
          if (!ctx) return resolve();
          ctx.drawImage(img, 0, 0);
          ctx.save();
          ctx.globalAlpha = 0.25;
          ctx.fillStyle = "#ff0000";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `bold ${Math.max(img.width / 12, 24)}px sans-serif`;
          ctx.fillText("僅供勞務報酬申報使用", img.width / 2, img.height / 2);
          ctx.restore();
          setFormImages((prev) => ({ ...prev, [key]: canvas.toDataURL("image/jpeg", 0.6) }));
          resolve();
        };
      });
    } catch {
      showToast("圖片處理失敗", "error");
    }
  };

  const validateForm = () => {
    const required = [formValues.name, formValues.idNumber, formValues.phone, formValues.permanentAddress];
    if (config.show_amount) required.push(String(formValues.totalAmount || ""));
    if (config.show_bank) {
      required.push(formValues.bankName, formValues.branchName, formValues.accountNumber, formValues.accountHolder);
    }

    if (required.some((value) => !String(value).trim())) {
      showToast("請填寫所有必填欄位", "error");
      return false;
    }

    if (!/^[A-Z][12][0-9]{8}$/.test(formValues.idNumber)) {
      showToast("身分證字號格式不正確", "error");
      return false;
    }

    if (!formImages.idFrontImage || !formImages.idBackImage) {
      showToast("請上傳身分證正反面", "error");
      return false;
    }

    if (!formImages.signatureImage) {
      showToast("請簽名確認", "error");
      return false;
    }

    return true;
  };

  const buildPayload = () => ({
    ...formValues,
    mailingAddress: formValues.mailingAddress || formValues.permanentAddress,
    taxDeduction: deductions.tax,
    healthInsurance: deductions.health,
    netAmount: deductions.net,
    ...formImages,
  });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });

      if (!response.ok) {
        const error = (await response.json()) as { message?: string };
        throw new Error(error.message || "提交失敗");
      }

      showToast("表單提交成功");
      setFormValues(defaultFormValues);
      setFormImages(emptyImages);
      setSameAddress(false);
      clearSignature();
      await loadSubmissions();
    } catch (error) {
      const message = error instanceof Error ? error.message : "提交失敗";
      showToast(message, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderA4Html = (record: Submission | ReturnType<typeof buildPayload>) => {
    const incomeTypeLabels: Record<string, string> = {
      "50": "50 薪資所得",
      "9A": "9A 執行業務所得",
      "9B": "9B 稿費",
      "92": "92 其他所得",
    };

    return `
      <div style="width:210mm;min-height:297mm;padding:15mm;background:#fff;font-family:'Noto Sans TC',sans-serif;font-size:12px;line-height:1.6;">
        <div style="text-align:center;margin-bottom:20px;">
          ${config.company_name ? `<h1 style="font-size:20px;font-weight:bold;">${config.company_name}</h1>` : ""}
          <h2 style="font-size:18px;font-weight:bold;border-bottom:2px solid #000;padding-bottom:8px;">勞務報酬領款收據</h2>
        </div>
        <p><b>姓名：</b>${record.name}　<b>身分證：</b>${record.idNumber}　<b>電話：</b>${record.phone}</p>
        <p><b>戶籍地址：</b>${record.permanentAddress}</p>
        <p><b>通訊地址：</b>${record.mailingAddress}</p>
        ${config.show_bank ? `<p><b>銀行：</b>${record.bankName} ${record.branchName} / ${record.accountNumber} / ${record.accountHolder}</p>` : ""}
        <p><b>勞務內容：</b>${config.service_content}</p>
        <p><b>所得類別：</b>${incomeTypeLabels[record.incomeType] || record.incomeType}</p>
        ${config.show_amount ? `<p><b>總金額：</b>NT$ ${Number(record.totalAmount).toLocaleString()}　<b>所得稅：</b>NT$ ${Number(record.taxDeduction).toLocaleString()}　<b>二代健保：</b>NT$ ${Number(record.healthInsurance).toLocaleString()}　<b>淨額：</b>NT$ ${Number(record.netAmount).toLocaleString()}</p>` : ""}
        <div style="display:flex;gap:12px;margin-top:14px;">
          <div style="flex:1;border:1px solid #333;padding:8px;"><div>身分證正面</div><img src="${record.idFrontImage}" style="max-width:100%;max-height:170px;"/></div>
          <div style="flex:1;border:1px solid #333;padding:8px;"><div>身分證反面</div><img src="${record.idBackImage}" style="max-width:100%;max-height:170px;"/></div>
        </div>
        ${record.passbookImage ? `<div style="margin-top:12px;border:1px solid #333;padding:8px;"><div>存摺封面</div><img src="${record.passbookImage}" style="max-width:220px;max-height:170px;"/></div>` : ""}
        <div style="margin-top:18px;border:2px solid #333;padding:12px;background:#fffbeb;">茲收到 <b>${config.company_name || "本公司"}</b> 所給付之勞務報酬，上述資料經本人確認無誤。</div>
        <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:20px;">
          <div>填表日期：${new Date("createdAt" in record ? record.createdAt : Date.now()).toLocaleDateString("zh-TW")}</div>
          <div style="text-align:center;"><div>領款人簽名</div><img src="${record.signatureImage}" style="max-height:70px;border-bottom:2px solid #333;min-width:200px;"/></div>
        </div>
      </div>`;
  };

  const printHtml = (html: string, title: string) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>${title}</title></head><body style="margin:0;background:#fff;">${html}</body></html>`);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <nav className="bg-gradient-to-r from-blue-800 to-blue-900 text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <h1 className="text-xl font-bold">勞務報酬領款收據</h1>
          <div className="flex gap-2">
            <button onClick={() => setView("form")} className={`rounded-lg px-4 py-2 transition ${view === "form" ? "bg-white/40" : "bg-white/20 hover:bg-white/30"}`}>填寫表單</button>
            <button onClick={() => setView("admin")} className={`rounded-lg px-4 py-2 transition ${view === "admin" ? "bg-white/40" : "bg-white/20 hover:bg-white/30"}`}>後台管理</button>
          </div>
        </div>
      </nav>

      {view === "form" ? (
        <div className="mx-auto max-w-4xl p-6">
          <div className="rounded-2xl bg-white p-8 shadow-xl">
            <div className="mb-8 text-center">
              {config.company_name ? <h2 className="mb-2 text-2xl font-bold text-blue-900">{config.company_name}</h2> : null}
              <h3 className="text-xl text-slate-700">勞務報酬領款收據</h3>
            </div>

            <form className="space-y-6" onSubmit={handleSubmit}>
              <section className="grid gap-4 border-b pb-6 md:grid-cols-2">
                <input className="rounded-lg border px-4 py-2" placeholder="姓名*" value={formValues.name} onChange={(e) => setFormValues((p) => ({ ...p, name: e.target.value }))} />
                <input className="rounded-lg border px-4 py-2" placeholder="身分證字號*" value={formValues.idNumber} onChange={(e) => setFormValues((p) => ({ ...p, idNumber: e.target.value.toUpperCase() }))} />
                <input className="rounded-lg border px-4 py-2" placeholder="電話*" value={formValues.phone} onChange={(e) => setFormValues((p) => ({ ...p, phone: e.target.value }))} />
                <input className="rounded-lg border px-4 py-2 md:col-span-2" placeholder="戶籍地址*" value={formValues.permanentAddress} onChange={(e) => {
                  const value = e.target.value;
                  setFormValues((p) => ({ ...p, permanentAddress: value, mailingAddress: sameAddress ? value : p.mailingAddress }));
                }} />
                <label className="md:col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={sameAddress} onChange={(e) => {
                  setSameAddress(e.target.checked);
                  if (e.target.checked) {
                    setFormValues((p) => ({ ...p, mailingAddress: p.permanentAddress }));
                  }
                }} />同戶籍地址</label>
                <input className="rounded-lg border px-4 py-2 md:col-span-2" placeholder="通訊地址" value={formValues.mailingAddress} onChange={(e) => setFormValues((p) => ({ ...p, mailingAddress: e.target.value }))} />
              </section>

              {config.show_bank ? (
                <section className="grid gap-4 border-b pb-6 md:grid-cols-2">
                  <input className="rounded-lg border px-4 py-2" placeholder="銀行名稱*" value={formValues.bankName} onChange={(e) => setFormValues((p) => ({ ...p, bankName: e.target.value }))} />
                  <input className="rounded-lg border px-4 py-2" placeholder="分行名稱*" value={formValues.branchName} onChange={(e) => setFormValues((p) => ({ ...p, branchName: e.target.value }))} />
                  <input className="rounded-lg border px-4 py-2" placeholder="帳號*" value={formValues.accountNumber} onChange={(e) => setFormValues((p) => ({ ...p, accountNumber: e.target.value }))} />
                  <input className="rounded-lg border px-4 py-2" placeholder="戶名*" value={formValues.accountHolder} onChange={(e) => setFormValues((p) => ({ ...p, accountHolder: e.target.value }))} />
                  <label className="md:col-span-2 block rounded-lg border-2 border-dashed p-4 text-center hover:border-blue-500">
                    存摺封面上傳
                    <input type="file" className="mt-2 block w-full" accept="image/*" onChange={(e) => void handleImageUpload(e, "passbookImage")} />
                    {formImages.passbookImage ? <img src={formImages.passbookImage} className="mx-auto mt-3 max-h-28 rounded" alt="passbook" /> : null}
                  </label>
                </section>
              ) : null}

              <section className="grid gap-4 border-b pb-6 md:grid-cols-2">
                <div className="md:col-span-2 rounded-lg bg-slate-50 p-3">勞務內容：{config.service_content}</div>
                {config.show_amount ? <input type="number" className="rounded-lg border px-4 py-2" placeholder="總金額*" value={formValues.totalAmount || ""} onChange={(e) => setFormValues((p) => ({ ...p, totalAmount: Number(e.target.value) }))} /> : null}
                <select className="rounded-lg border px-4 py-2" value={formValues.incomeType} onChange={(e) => setFormValues((p) => ({ ...p, incomeType: e.target.value }))}>
                  <option value="50">50 薪資所得</option>
                  <option value="9A">9A 執行業務所得</option>
                  <option value="9B">9B 稿費</option>
                  <option value="92">92 其他所得</option>
                </select>
                {config.show_amount ? (
                  <div className="md:col-span-2 rounded-lg bg-slate-50 p-4 text-sm">
                    <p>代扣所得稅 10%：NT$ {deductions.tax.toLocaleString()}</p>
                    <p>代扣二代健保 2.11%：NT$ {deductions.health.toLocaleString()}</p>
                    <p className="font-bold text-blue-800">支領淨額：NT$ {deductions.net.toLocaleString()}</p>
                    <p className="mt-1 text-xs text-slate-500">{deductions.note}</p>
                  </div>
                ) : null}
              </section>

              <section className="grid gap-4 border-b pb-6 md:grid-cols-2">
                <label className="block rounded-lg border-2 border-dashed p-4 text-center hover:border-blue-500">
                  身分證正面*
                  <input type="file" className="mt-2 block w-full" accept="image/*" onChange={(e) => void handleImageUpload(e, "idFrontImage", true)} />
                  {formImages.idFrontImage ? <img src={formImages.idFrontImage} className="mx-auto mt-3 max-h-28 rounded" alt="front" /> : null}
                </label>
                <label className="block rounded-lg border-2 border-dashed p-4 text-center hover:border-blue-500">
                  身分證反面*
                  <input type="file" className="mt-2 block w-full" accept="image/*" onChange={(e) => void handleImageUpload(e, "idBackImage", true)} />
                  {formImages.idBackImage ? <img src={formImages.idBackImage} className="mx-auto mt-3 max-h-28 rounded" alt="back" /> : null}
                </label>
              </section>

              <section className="border-b pb-6">
                <p className="mb-2 text-sm">領款人簽名*</p>
                <canvas ref={canvasRef} className="h-[200px] w-full touch-none rounded-lg border-2 bg-white" />
                <button type="button" onClick={clearSignature} className="mt-2 text-sm text-blue-700 hover:text-blue-900">清除簽名</button>
              </section>

              <div className="flex justify-center gap-4 pt-2">
                <button type="button" onClick={() => setPreviewOpen(true)} className="rounded-lg bg-slate-600 px-6 py-3 font-medium text-white hover:bg-slate-700">預覽表單</button>
                <button type="submit" disabled={isSubmitting} className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:bg-blue-300">{isSubmitting ? "提交中..." : "確認送出"}</button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        <div className="mx-auto grid max-w-7xl gap-6 p-6 lg:grid-cols-3">
          <div className="rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-bold">系統設定</h3>
            <div className="space-y-3">
              <input className="w-full rounded-lg border px-4 py-2" placeholder="公司名稱" value={config.company_name} onChange={(e) => setConfig((p) => ({ ...p, company_name: e.target.value }))} />
              <textarea className="w-full rounded-lg border px-4 py-2" rows={3} placeholder="勞務內容" value={config.service_content} onChange={(e) => setConfig((p) => ({ ...p, service_content: e.target.value }))} />
              <input type="number" className="w-full rounded-lg border px-4 py-2" placeholder="基本工資門檻" value={config.minimum_wage} onChange={(e) => setConfig((p) => ({ ...p, minimum_wage: Number(e.target.value) }))} />
              <label className="flex items-center gap-2"><input type="checkbox" checked={config.show_amount} onChange={(e) => setConfig((p) => ({ ...p, show_amount: e.target.checked }))} />顯示金額欄位</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={config.show_bank} onChange={(e) => setConfig((p) => ({ ...p, show_bank: e.target.checked }))} />顯示銀行欄位</label>
              <button onClick={() => void saveSettings()} className="w-full rounded-lg bg-blue-600 py-2 font-medium text-white hover:bg-blue-700">儲存設定</button>
            </div>
          </div>

          <div className="lg:col-span-2 rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">已提交資料</h3>
              <span className="text-sm text-slate-500">共 {submissions.length} 筆</span>
            </div>
            <div className="max-h-[600px] space-y-3 overflow-y-auto">
              {submissions.length === 0 ? <p className="py-8 text-center text-slate-500">尚無提交資料</p> : null}
              {submissions.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    setDetailRecord(sub);
                    setDetailOpen(true);
                  }}
                  className="w-full rounded-lg border p-4 text-left hover:bg-slate-50"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">{sub.name}</p>
                      <p className="text-sm text-slate-500">{sub.idNumber}</p>
                    </div>
                    <div className="text-right text-sm">
                      <p>{new Date(sub.createdAt).toLocaleDateString("zh-TW")}</p>
                      {config.show_amount ? <p className="font-medium text-blue-700">NT$ {sub.totalAmount.toLocaleString()}</p> : null}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {previewOpen ? (
        <div className="fixed inset-0 z-50 overflow-auto bg-black/50 p-4">
          <div className="mx-auto my-6 max-w-4xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b p-4">
              <h3 className="font-bold">表單預覽</h3>
              <div className="flex gap-2">
                <button onClick={() => printHtml(renderA4Html(buildPayload()), "勞務報酬領款收據")} className="rounded-lg bg-green-600 px-4 py-2 text-sm text-white hover:bg-green-700">匯出 PDF</button>
                <button onClick={() => setPreviewOpen(false)} className="rounded-lg bg-slate-200 px-4 py-2 text-sm hover:bg-slate-300">關閉</button>
              </div>
            </div>
            <div className="max-h-[70vh] overflow-auto p-4" dangerouslySetInnerHTML={{ __html: renderA4Html(buildPayload()) }} />
          </div>
        </div>
      ) : null}

      {detailOpen && detailRecord ? (
        <div className="fixed inset-0 z-50 overflow-auto bg-black/50 p-4">
          <div className="mx-auto my-6 max-w-4xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b p-4">
              <h3 className="font-bold">資料詳情</h3>
              <div className="flex gap-2">
                <button onClick={() => printHtml(renderA4Html(detailRecord), `勞務報酬領款收據-${detailRecord.name}`)} className="rounded-lg bg-green-600 px-4 py-2 text-sm text-white hover:bg-green-700">匯出 PDF</button>
                <button onClick={() => setDetailOpen(false)} className="rounded-lg bg-slate-200 px-4 py-2 text-sm hover:bg-slate-300">關閉</button>
              </div>
            </div>
            <div className="max-h-[70vh] overflow-auto p-4" dangerouslySetInnerHTML={{ __html: renderA4Html(detailRecord) }} />
          </div>
        </div>
      ) : null}

      {toast ? (
        <div className={`fixed bottom-4 right-4 z-50 rounded-lg px-6 py-3 text-white shadow-lg ${toast.type === "error" ? "bg-red-600" : "bg-green-600"}`}>
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
