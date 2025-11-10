import jsPDF from 'jspdf';
import 'jspdf-autotable';

const translations = {
  en: {
    invoice: 'INVOICE',
    invoiceIssuer: 'Invoice Issuer',
    invoiceRecipient: 'Invoice Recipient',
    invoiceNumber: 'Invoice #',
    customerNumber: 'Customer #',
    invoiceDate: 'Invoice Date',
    project: 'Project',
    servicePeriod: 'Service Period',
    position: 'Position',
    quantity: 'Quantity',
    rate: 'Rate',
    amount: 'Amount',
    subtotal: 'NET AMOUNT',
    taxRate: 'TAX RATE',
    taxAmount: 'TAX AMOUNT',
    total: 'TOTAL',
    notesAndRemarks: 'Notes and Remarks',
    paymentMethod: 'Payment Method',
    paymentTerms: 'Payment due within 7 days of receipt of invoice.',
    taxExemption: 'Tax Exemption Reasons',
    taxExemptionText: 'Category AE-0% Tax liability of the service recipient according to § 13b UStG.',
    bankDetails: 'Bank Details',
    greeting: 'Sincerely',
    noProject: 'No Project/Service Period specified',
  },
  de: {
    invoice: 'RECHNUNG',
    invoiceIssuer: 'Rechnungssteller',
    invoiceRecipient: 'Rechnungsempfänger',
    invoiceNumber: 'Rechnungsnummer',
    customerNumber: 'Kundennummer',
    invoiceDate: 'Rechnungsdatum',
    project: 'Baustelle',
    servicePeriod: 'LZ',
    position: 'Position',
    quantity: 'Menge',
    rate: 'Preis',
    amount: 'Betrag',
    subtotal: 'NETTOBETRAG',
    taxRate: 'STEUERSATZ',
    taxAmount: 'UMSATZSTEUER',
    total: 'SUMME',
    notesAndRemarks: 'Hinweise und Bemerkungen',
    paymentMethod: 'Zahlungsweise',
    paymentTerms: 'Rechnungsbetrag zahlbar innerhalb von 7 Tagen nach Rechnungserhalt.',
    taxExemption: 'Steuerbefreiungsgründe',
    taxExemptionText: 'Kategorie AE-0% Steuerschuldnerschaft des Leistungsempfängers nach § 13b UStG.',
    bankDetails: 'Bankverbindung',
    greeting: 'Mit freundlichen Grüßen',
    noProject: 'Kein Projekt/Leistungszeitraum angegeben',
  },
  pl: {
    invoice: 'FAKTURA',
    invoiceIssuer: 'Wystawca faktury',
    invoiceRecipient: 'Odbiorca faktury',
    invoiceNumber: 'Numer faktury',
    customerNumber: 'Numer klienta',
    invoiceDate: 'Data wystawienia',
    project: 'Projekt',
    servicePeriod: 'Okres świadczenia usług',
    position: 'Pozycja',
    quantity: 'Ilość',
    rate: 'Stawka',
    amount: 'Kwota',
    subtotal: 'KWOTA NETTO',
    taxRate: 'STAWKA VAT',
    taxAmount: 'KWOTA VAT',
    total: 'SUMA',
    notesAndRemarks: 'Uwagi i adnotacje',
    paymentMethod: 'Sposób płatności',
    paymentTerms: 'Płatność w ciągu 7 dni od otrzymania faktury.',
    taxExemption: 'Podstawa zwolnienia z VAT',
    taxExemptionText: 'Kategoria AE-0% Odwrotne obciążenie VAT przez odbiorcę usługi zgodnie z art. 17 ust. 1 pkt 4 ustawy o VAT.',
    bankDetails: 'Dane bankowe',
    greeting: 'Z poważaniem',
    noProject: 'Nie określono projektu/okresu świadczenia usług',
  },
  es: {
    invoice: 'FACTURA',
    invoiceIssuer: 'Emisor de la factura',
    invoiceRecipient: 'Destinatario de la factura',
    invoiceNumber: 'Número de factura',
    customerNumber: 'Número de cliente',
    invoiceDate: 'Fecha de la factura',
    project: 'Proyecto',
    servicePeriod: 'Período de servicio',
    position: 'Posición',
    quantity: 'Cantidad',
    rate: 'Tarifa',
    amount: 'Importe',
    subtotal: 'IMPORTE NETO',
    taxRate: 'TASA DE IMPUESTOS',
    taxAmount: 'IMPORTE DE IMPUESTOS',
    total: 'TOTAL',
    notesAndRemarks: 'Notas y Observaciones',
    paymentMethod: 'Método de pago',
    paymentTerms: 'Pago a realizar dentro de los 7 días siguientes a la recepción de la factura.',
    taxExemption: 'Motivos de exención de impuestos',
    taxExemptionText: 'Categoría AE-0% Inversión del sujeto pasivo del impuesto sobre el valor añadido según el artículo 13b de la UStG.',
    bankDetails: 'Datos bancarios',
    greeting: 'Atentamente',
    noProject: 'No se especificó Proyecto/Período de servicio',
  },
};

export const generateInvoicePdf = (invoiceData, lang = 'en') => {
  const doc = new jsPDF();
  const t = translations[lang] || translations.en;
  const margin = 14;
  const lineHeight = 6;
  let y = 22;

  // --- Header ---
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text(t.invoice, margin, y);
  y += lineHeight / 2;
  doc.setLineWidth(0.5);
  doc.line(margin, y, 210 - margin, y);
  y += lineHeight;

  // Sub-header with company info (mocked for now, assuming it's a setting)
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('Czernuszewicz Krzysztof - c/o Büroservice Mir - Grunewaldstraße 71A', margin, y);
  y += lineHeight * 2;

  // --- Parties (Issuer and Recipient) ---
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(t.invoiceIssuer, margin, y);
  doc.text(t.invoiceRecipient, 105, y);
  y += lineHeight;

  doc.setFont('helvetica', 'normal');
  doc.text(invoiceData.issuer.name, margin, y);
  doc.text(invoiceData.recipient.name, 105, y);
  y += lineHeight;

  doc.text(invoiceData.issuer.addressLine1, margin, y);
  doc.text(invoiceData.recipient.addressLine1, 105, y);
  y += lineHeight;

  doc.text(invoiceData.issuer.addressLine2, margin, y);
  doc.text(invoiceData.recipient.addressLine2, 105, y);
  y += lineHeight;

  doc.text(invoiceData.issuer.taxId, margin, y);
  doc.text(invoiceData.recipient.taxId, 105, y);
  y += lineHeight * 2;

  // --- Invoice Metadata ---
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`${t.invoiceNumber}:`, margin, y);
  doc.setFont('helvetica', 'normal');
  doc.text(invoiceData.number, margin + 30, y);

  doc.setFont('helvetica', 'bold');
  doc.text(`${t.customerNumber}:`, margin + 60, y);
  doc.setFont('helvetica', 'normal');
  doc.text(invoiceData.customerNumber, margin + 90, y);

  doc.setFont('helvetica', 'bold');
  doc.text(`${t.invoiceDate}:`, margin + 120, y);
  doc.setFont('helvetica', 'normal');
  doc.text(invoiceData.date, margin + 150, y);
  y += lineHeight * 2;

  // --- Project and Service Period ---
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`${t.project}:`, margin, y);
  doc.setFont('helvetica', 'normal');
  doc.text(invoiceData.project || t.noProject, margin + 20, y);
  y += lineHeight;

  doc.setFont('helvetica', 'bold');
  doc.text(`${t.servicePeriod}:`, margin, y);
  doc.setFont('helvetica', 'normal');
  doc.text(invoiceData.servicePeriod || t.noProject, margin + 20, y);
  y += lineHeight * 2;

  // --- Items Table ---
  const tableColumn = [t.position, t.quantity, t.rate, t.amount];
  const tableRows = [];

  invoiceData.items.forEach(item => {
    const itemData = [
      item.description,
      item.quantity.toFixed(2),
      item.rate.toFixed(2),
      (item.quantity * item.rate).toFixed(2),
    ];
    tableRows.push(itemData);
  });

doc.autoTable({
    head: [tableColumn],
    body: tableRows,
    startY: y,
    theme: 'grid',
    styles: {
      font: 'helvetica', // Globalna czcionka
      fontSize: 10,
      cellPadding: 2,
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
      overflow: 'linebreak', // Dodanie obsługi łamania linii
    },
    headStyles: {
      font: 'helvetica', // Czcionka dla nagłówka
      fillColor: [230, 230, 230],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 80, font: 'helvetica', fontStyle: 'normal' }, // Dodanie definicji czcionki
      1: { cellWidth: 30, halign: 'right', font: 'helvetica', fontStyle: 'normal' },
      2: { cellWidth: 30, halign: 'right', font: 'helvetica', fontStyle: 'normal' },
      3: { cellWidth: 30, halign: 'right', font: 'helvetica', fontStyle: 'normal' },
    },
  });

  y = doc.lastAutoTable.finalY + lineHeight;

  // --- Totals ---
  const totalX = 210 - margin - 30; // Align to the right of the table
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');

  // Subtotal
  doc.text(`${t.subtotal}:`, totalX - 30, y, { align: 'right' });
  doc.text(invoiceData.subtotal.toFixed(2), totalX, y, { align: 'right' });
  y += lineHeight;

  // Tax Rate
  doc.text(`${t.taxRate}:`, totalX - 30, y, { align: 'right' });
  doc.text(`${invoiceData.taxRate.toFixed(2)} %`, totalX, y, { align: 'right' });
  y += lineHeight;

  // Tax Amount
  doc.text(`${t.taxAmount}:`, totalX - 30, y, { align: 'right' });
  doc.text(invoiceData.taxAmount.toFixed(2), totalX, y, { align: 'right' });
  y += lineHeight;

  // Total (SUMME)
  doc.setFont('helvetica', 'bold');
  doc.text(`${t.total}:`, totalX - 30, y, { align: 'right' });
  doc.text(invoiceData.total.toFixed(2), totalX, y, { align: 'right' });
  y += lineHeight * 2;

  // --- Notes and Remarks ---
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(t.notesAndRemarks, margin, y);
  y += lineHeight;

  doc.setFont('helvetica', 'normal');
  doc.text(t.paymentTerms, margin, y);
  y += lineHeight * 2;

  // --- Tax Exemption ---
  doc.setFont('helvetica', 'bold');
  doc.text(t.taxExemption, margin, y);
  y += lineHeight;

  doc.setFont('helvetica', 'normal');
  doc.text(t.taxExemptionText, margin, y);
  y += lineHeight * 2;

  // --- Payment Method ---
  doc.setFont('helvetica', 'bold');
  doc.text(`${t.paymentMethod}:`, margin, y);
  doc.setFont('helvetica', 'normal');
  doc.text(invoiceData.paymentMethod, margin + 30, y);
  y += lineHeight * 2;

  // --- Footer (Bank Details and Greeting) ---
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(t.greeting, margin, 250); // Fixed position for greeting

  doc.setFont('helvetica', 'normal');
  doc.text(invoiceData.issuer.name, margin, 256); // Fixed position for name

  doc.setFont('helvetica', 'bold');
  doc.text(t.bankDetails, 105, 250); // Fixed position for bank details
  doc.setFont('helvetica', 'normal');
  doc.text(invoiceData.issuer.bankDetails, 105, 256); // Fixed position for bank details

  // Save the PDF
  doc.save(`invoice-${invoiceData.number}.pdf`);
};
