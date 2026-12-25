import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Linking, Platform } from 'react-native';
import { Language, MerchantSettings, Transaction } from '../types';
import { formatMoney } from '../i18n';

export function buildInvoiceText(tx: Transaction, settings: MerchantSettings): string {
  const lang = settings.language;
  const remaining = Math.max(0, tx.totalAmount - tx.paidAmount);
  const dateStr = new Date(tx.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US');
  const invNo = tx.id.slice(-6).toUpperCase();
  const shop = settings.shopName || (lang === 'ar' ? 'التاجر الذكي' : 'Smart Merchant');

  if (lang === 'ar') {
    const lines = [
      `🧾 فاتورة #${invNo} - ${shop}`,
      `التاريخ: ${dateStr}`,
      tx.partyName ? `العميل: ${tx.partyName}` : '',
      `--------------------------`,
      `الصنف: ${tx.title}`,
      `الكمية: ${tx.quantity} × ${formatMoney(tx.unitPrice, settings.currency, lang)}`,
      `الإجمالي: ${formatMoney(tx.totalAmount, settings.currency, lang)}`,
      `المدفوع: ${formatMoney(tx.paidAmount, settings.currency, lang)}`,
      remaining > 0 ? `المتبقي (آجل): ${formatMoney(remaining, settings.currency, lang)}` : `الحالة: خالص ✅`,
      remaining > 0 ? `\nمرحباً ${tx.partyName || ''}، تذكير بسيط بالمبلغ المتبقي وشكراً لتعاملكم معنا 🌷` : `\nشكراً لتعاملكم معنا! 🌷`,
      !settings.isPro ? `\n— تم الإنشاء بواسطة تطبيق التاجر الذكي` : '',
    ];
    return lines.filter(Boolean).join('\n');
  }

  const lines = [
    `🧾 Invoice #${invNo} - ${shop}`,
    `Date: ${dateStr}`,
    tx.partyName ? `Customer: ${tx.partyName}` : '',
    `--------------------------`,
    `Item: ${tx.title}`,
    `Qty: ${tx.quantity} × ${formatMoney(tx.unitPrice, settings.currency, lang)}`,
    `Total: ${formatMoney(tx.totalAmount, settings.currency, lang)}`,
    `Paid: ${formatMoney(tx.paidAmount, settings.currency, lang)}`,
    remaining > 0 ? `Balance Due: ${formatMoney(remaining, settings.currency, lang)}` : `Status: Paid ✅`,
    remaining > 0 ? `\nHi ${tx.partyName || ''}, friendly reminder about the remaining balance. Thank you!` : `\nThank you for your business!`,
    !settings.isPro ? `\n— Created with Smart Merchant` : '',
  ];
  return lines.filter(Boolean).join('\n');
}

export function buildInvoiceHtml(tx: Transaction, settings: MerchantSettings): string {
  const lang: Language = settings.language;
  const isRtl = lang === 'ar';
  const remaining = Math.max(0, tx.totalAmount - tx.paidAmount);
  const dateStr = new Date(tx.createdAt).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US');
  const invNo = tx.id.slice(-6).toUpperCase();
  const shop = settings.shopName || (isRtl ? 'التاجر الذكي' : 'Smart Merchant');

  return `
  <!DOCTYPE html>
  <html dir="${isRtl ? 'rtl' : 'ltr'}" lang="${lang}">
  <head>
    <meta charset="UTF-8" />
    <style>
      body { font-family: Arial, sans-serif; color: #0F172A; padding: 32px; background: #ffffff; }
      .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #0F766E; padding-bottom: 16px; margin-bottom: 24px; }
      .shop { font-size: 26px; font-weight: bold; color: #0F766E; }
      .meta { font-size: 13px; color: #475569; margin-top: 6px; }
      .badge { display: inline-block; padding: 6px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; background: ${remaining > 0 ? '#FEF3C7' : '#D1FAE5'}; color: ${remaining > 0 ? '#B45309' : '#047857'}; }
      table { width: 100%; border-collapse: collapse; margin: 20px 0; }
      th { background: #F1F5F9; padding: 12px; text-align: ${isRtl ? 'right' : 'left'}; font-size: 13px; color: #475569; }
      td { padding: 14px 12px; border-bottom: 1px solid #E2E8F0; font-size: 15px; }
      .totals { margin-top: 20px; border-top: 2px solid #E2E8F0; padding-top: 16px; }
      .total-row { display: flex; justify-content: space-between; font-size: 16px; margin-bottom: 8px; }
      .grand { font-size: 20px; font-weight: bold; color: #0F766E; }
      .due { color: #D97706; font-weight: bold; }
      .footer { margin-top: 48px; text-align: center; font-size: 12px; color: #94A3B8; border-top: 1px dashed #CBD5E1; padding-top: 14px; }
    </style>
  </head>
  <body>
    <div class="header">
      <div>
        <div class="shop">${shop}</div>
        ${settings.phone ? `<div class="meta">${settings.phone}</div>` : ''}
        ${settings.address ? `<div class="meta">${settings.address}</div>` : ''}
      </div>
      <div style="text-align:${isRtl ? 'left' : 'right'}">
        <div style="font-size:18px;font-weight:bold;">${isRtl ? 'فاتورة' : 'INVOICE'} #${invNo}</div>
        <div class="meta">${dateStr}</div>
        <div style="margin-top:8px;"><span class="badge">${remaining > 0 ? (isRtl ? 'متبقي آجل' : 'Balance Due') : isRtl ? 'مدفوعة' : 'Paid'}</span></div>
      </div>
    </div>

    ${tx.partyName ? `<p style="font-size:15px;"><strong>${isRtl ? 'العميل / الطرف:' : 'Customer:'}</strong> ${tx.partyName}</p>` : ''}

    <table>
      <thead>
        <tr>
          <th>${isRtl ? 'الصنف / البيان' : 'Item'}</th>
          <th>${isRtl ? 'الكمية' : 'Qty'}</th>
          <th>${isRtl ? 'سعر الوحدة' : 'Unit Price'}</th>
          <th>${isRtl ? 'الإجمالي' : 'Total'}</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${tx.title}</td>
          <td>${tx.quantity}</td>
          <td>${formatMoney(tx.unitPrice, settings.currency, lang)}</td>
          <td>${formatMoney(tx.totalAmount, settings.currency, lang)}</td>
        </tr>
      </tbody>
    </table>

    <div class="totals">
      <div class="total-row grand">
        <span>${isRtl ? 'الإجمالي الكلي' : 'Grand Total'}</span>
        <span>${formatMoney(tx.totalAmount, settings.currency, lang)}</span>
      </div>
      <div class="total-row">
        <span>${isRtl ? 'المدفوع' : 'Paid'}</span>
        <span>${formatMoney(tx.paidAmount, settings.currency, lang)}</span>
      </div>
      ${
        remaining > 0
          ? `<div class="total-row due"><span>${isRtl ? 'المتبقي (آجل)' : 'Balance Due'}</span><span>${formatMoney(remaining, settings.currency, lang)}</span></div>`
          : ''
      }
    </div>

    <div class="footer">
      ${isRtl ? 'شكراً لتعاملكم معنا!' : 'Thank you for your business!'}
      ${!settings.isPro ? `<br/>${isRtl ? 'تم الإنشاء بواسطة تطبيق التاجر الذكي' : 'Created with Smart Merchant App'}` : ''}
    </div>
  </body>
  </html>`;
}

export async function shareInvoicePdf(tx: Transaction, settings: MerchantSettings): Promise<boolean> {
  try {
    const html = buildInvoiceHtml(tx, settings);
    if (Platform.OS === 'web') {
      await Print.printAsync({ html });
      return true;
    }
    const { uri } = await Print.printToFileAsync({ html });
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: settings.language === 'ar' ? 'مشاركة الفاتورة PDF' : 'Share Invoice PDF',
        UTI: 'com.adobe.pdf',
      });
      return true;
    }
    await Print.printAsync({ html });
    return true;
  } catch {
    return false;
  }
}

export async function openWhatsAppInvoice(tx: Transaction, settings: MerchantSettings): Promise<boolean> {
  try {
    const message = encodeURIComponent(buildInvoiceText(tx, settings));
    const digitsOnly = (tx.partyPhone || '').replace(/\D/g, '');
    const url = digitsOnly ? `https://wa.me/${digitsOnly}?text=${message}` : `https://wa.me/?text=${message}`;
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}
