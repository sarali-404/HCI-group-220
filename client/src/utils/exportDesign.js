import { jsPDF } from 'jspdf';

/**
 * Download the current canvas as a PNG file.
 * @param {HTMLCanvasElement} glCanvas - the WebGL canvas element
 * @param {string} filename
 */
export const exportPNG = (glCanvas, filename = 'room-design') => {
    // WebGL canvases need preserveDrawingBuffer:true OR we can use the gl.readPixels approach.
    // R3F exposes gl.domElement which is the <canvas> element.
    const dataUrl = glCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `${filename}.png`;
    link.href = dataUrl;
    link.click();
};

/**
 * Build a professional PDF with:
 * - Header (design name, date, view type)
 * - Room info table (shape, dimensions)
 * - Canvas screenshot
 * - Furniture legend
 */
export const exportPDF = (glCanvas, { designName, roomData, furnitureItems, is3D }) => {
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageW = pdf.internal.pageSize.getWidth();   // 297mm
    const pageH = pdf.internal.pageSize.getHeight();  // 210mm
    const margin = 15;

    // ── Brand colours
    const accentR = 184, accentG = 122, accentB = 75;  // #B87A4B
    const darkR = 45, darkG = 42, darkB = 38;           // #2d2a26

    // ── Header bar
    pdf.setFillColor(accentR, accentG, accentB);
    pdf.rect(0, 0, pageW, 20, 'F');

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(16);
    pdf.setTextColor(255, 255, 255);
    pdf.text('VIZO — Room Design Export', margin, 13);

    const now = new Date();
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'normal');
    pdf.text(now.toLocaleString(), pageW - margin, 13, { align: 'right' });

    // ── Design title
    pdf.setTextColor(darkR, darkG, darkB);
    pdf.setFontSize(13);
    pdf.setFont('helvetica', 'bold');
    pdf.text(designName || 'Untitled Design', margin, 30);

    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(100, 100, 100);
    pdf.text(`View: ${is3D ? '3D Perspective' : '2D Floor Plan'}`, margin, 36);

    // ── Room info (No Box)
    const infoX = margin;
    const infoY = 40;
    const infoW = 85;

    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(accentR, accentG, accentB);
    pdf.text('Room Profile', infoX, infoY);

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(darkR, darkG, darkB);
    const shape = roomData?.shape || 'rectangle';
    const length = roomData?.length ?? '–';
    const width = roomData?.width ?? '–';
    const height = roomData?.height ?? '–';

    const infoLines = [
        ['Shape', shape.charAt(0).toUpperCase() + shape.slice(1)],
        ['Dimensions', `${length}m × ${width}m`],
        ['Ceiling Height', `${height}m`],
        ['Floor Area', `${(length * width).toFixed(1)} m²`],
    ];

    pdf.setFontSize(8);
    infoLines.forEach(([label, value], i) => {
        const ty = infoY + 8 + i * 5;
        pdf.setFont('helvetica', 'bold');
        pdf.text(`${label}:`, infoX, ty);
        pdf.setFont('helvetica', 'normal');
        pdf.text(value, infoX + 25, ty);
    });

    // ── Furniture List with Prices
    const legX = margin;
    const legY = infoY + 35;

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.setTextColor(accentR, accentG, accentB);
    pdf.text('Estimated Cost', legX, legY);

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(darkR, darkG, darkB);
    pdf.setFontSize(8);

    const groupedItems = furnitureItems.reduce((acc, item) => {
        const existing = acc.find(i => i.name === item.name);
        if (existing) {
            existing.count += 1;
            existing.totalPrice += (item.price || 0);
        } else {
            acc.push({
                name: item.name,
                width: item.width,
                depth: item.depth,
                height: item.height,
                price: item.price || 0,
                totalPrice: item.price || 0,
                count: 1
            });
        }
        return acc;
    }, []);

    let legRow = 0;
    let grandTotal = 0;

    groupedItems.forEach((item) => {
        const ty = legY + 8 + legRow * 8;
        if (ty > pageH - 25) return; // overflow guard
        
        // Item Name & Quantity
        pdf.setFontSize(8);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(darkR, darkG, darkB);
        pdf.text(`${item.name} ${item.count > 1 ? `x ${item.count}` : ''}`, legX, ty);
        
        // Dimensions
        if (item.width && item.depth && item.height) {
            pdf.setFontSize(6.5);
            pdf.setTextColor(140, 140, 140);
            const dimText = `${item.width}m × ${item.depth}m × ${item.height}m`;
            pdf.text(dimText, legX, ty + 3.5);
        }
        
        // Price
        pdf.setFontSize(8);
        pdf.setTextColor(darkR, darkG, darkB);
        const priceStr = item.totalPrice > 0 ? `LKR ${item.totalPrice.toLocaleString()}` : 'Free';
        pdf.text(priceStr, legX + infoW - 5, ty, { align: 'right' });
        
        grandTotal += item.totalPrice;
        legRow++;
    });

    if (groupedItems.length === 0) {
        pdf.setTextColor(150, 150, 150);
        pdf.setFontSize(8);
        pdf.text('No furniture placed', legX, legY + 8);
    } else {
        // Draw total line
        const totalY = legY + 10 + legRow * 8;
        pdf.setDrawColor(220, 220, 220);
        pdf.setLineWidth(0.2);
        pdf.line(legX, totalY - 4, legX + infoW - 5, totalY - 4);
        
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8);
        pdf.setTextColor(accentR, accentG, accentB);
        pdf.text('Total', legX, totalY);
        pdf.text(`LKR ${grandTotal.toLocaleString()}`, legX + infoW - 5, totalY, { align: 'right' });
    }

    // ── Canvas screenshot
    const imgData = glCanvas.toDataURL('image/png');
    const imgX = margin + infoW + 5;
    const imgW = pageW - imgX - margin;
    const imgH = pageH - 30 - margin; // top=30, bottom margin

    pdf.addImage(imgData, 'PNG', imgX, 30, imgW, imgH, undefined, 'FAST');

    // ── Footer
    pdf.setFontSize(7);
    pdf.setFont('helvetica', 'italic');
    pdf.setTextColor(180, 180, 180);
    pdf.text('Generated by Vizo Room Planner', pageW / 2, pageH - 5, { align: 'center' });

    pdf.save(`${designName || 'room-design'}.pdf`);
};
