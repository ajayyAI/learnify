import { Logger } from '@nestjs/common';
import { Certificate } from '@prisma/client';
import PDFDocument from 'pdfkit';

/**
 * Generates a certificate PDF using PDFKit
 * Lightweight, Docker-friendly PDF generation without browser dependencies
 * Programmatically creates a professional certificate with high visual fidelity
 */
export class PdfkitCertificateGenerator {
  private readonly logger = new Logger(PdfkitCertificateGenerator.name);

  /**
   * Generate a PDF certificate programmatically using PDFKit
   * @param certificate The certificate data from the database
   * @param organizationName The organization name to display on the certificate
   * @param instructors Optional comma-separated list of instructors
   * @returns Buffer containing the complete PDF data
   */
  async generatePdf(
    certificate: Certificate,
    organizationName: string,
    instructors?: string,
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          layout: 'landscape',
          margin: 0,
          info: {
            Title: `Certificate - ${certificate.courseTitle}`,
            Author: organizationName,
            Subject: 'Certificate of Completion',
            Keywords: 'certificate, completion, course',
            CreationDate: new Date(),
          },
        });

        const chunks: Buffer[] = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', (error) => {
          this.logger.error(
            `PDF generation failed: ${error.message}`,
            error.stack,
          );
          reject(error);
        });

        const pageWidth = doc.page.width;
        const pageHeight = doc.page.height;

        this.drawBackground(doc, pageWidth, pageHeight);

        doc.save();
        const outerMargin = 12;
        doc
          .rect(
            outerMargin,
            outerMargin,
            pageWidth - outerMargin * 2,
            pageHeight - outerMargin * 2,
          )
          .clip();

        this.drawCornerDecorations(doc, pageWidth, pageHeight);

        doc.restore();

        this.drawHeader(doc, pageWidth);

        this.drawCertificateContent(
          doc,
          pageWidth,
          pageHeight,
          certificate,
          organizationName,
        );

        this.drawFooter(doc, pageWidth, pageHeight, certificate, instructors);

        doc.end();
      } catch (error) {
        this.logger.error(
          `PDF generation failed: ${error.message}`,
          error.stack,
        );
        reject(error);
      }
    });
  }

  /**
   * Draw certificate background and border
   */
  private drawBackground(
    // biome-ignore lint/correctness/noUndeclaredVariables: <explanation>
    doc: PDFKit.PDFDocument,
    width: number,
    height: number,
  ): void {
    doc.rect(0, 0, width, height).fill('#ffffff');

    const patternSize = 25;
    const patternOpacity = 0.015;

    doc.save();
    doc.rect(0, 0, width, height).clip();
    doc.strokeColor('#000000').lineWidth(1).opacity(patternOpacity);

    const numLines = Math.ceil((width + height) / patternSize);
    for (let i = -numLines; i <= numLines; i++) {
      const offset = i * patternSize;
      doc
        .moveTo(offset, 0)
        .lineTo(offset - height, height)
        .stroke();
    }

    doc.restore();

    const outerMargin = 12;
    doc
      .rect(
        outerMargin,
        outerMargin,
        width - outerMargin * 2,
        height - outerMargin * 2,
      )
      .lineWidth(2)
      .stroke('#f8f8f8');

    const innerMargin = outerMargin + 2;
    doc
      .rect(
        innerMargin,
        innerMargin,
        width - innerMargin * 2,
        height - innerMargin * 2,
      )
      .lineWidth(1)
      .stroke('#e0e0e0');
  }

  /**
   * Draw corner decorations
   */
  private drawCornerDecorations(
    // biome-ignore lint/correctness/noUndeclaredVariables: <explanation>
    doc: PDFKit.PDFDocument,
    width: number,
    height: number,
  ): void {
    const primaryColor = '#623de2';
    const lightColor = '#9e74fb';
    const accentColor = '#8a61f3';

    const verticalOffset = height - 85;

    // Bottom left corner decoration
    const bottomLeftX = -80;
    const bottomLeftY = verticalOffset;

    doc.save();
    doc.translate(bottomLeftX + 20, bottomLeftY - 20);
    this.drawSkewedRectangle(doc, 300, 120, -35, 5, 20, 5, 10, lightColor, 0.4);
    doc.restore();

    doc.save();
    doc.translate(bottomLeftX, bottomLeftY);
    this.drawSkewedRectangle(
      doc,
      280,
      100,
      -35,
      10,
      5,
      20,
      5,
      accentColor,
      0.6,
    );
    doc.restore();

    doc.save();
    doc.translate(bottomLeftX - 20, bottomLeftY + 30);
    this.drawSkewedRectangle(
      doc,
      250,
      90,
      -35,
      5,
      10,
      5,
      20,
      primaryColor,
      0.9,
    );
    doc.restore();

    // Bottom right corner decoration (mirror of left)
    const bottomRightX = width + 80;
    const bottomRightY = verticalOffset;

    doc.save();
    doc.translate(bottomRightX - 20, bottomRightY - 20);
    this.drawSkewedRectangle(doc, -300, 120, 35, 5, 20, 5, 10, lightColor, 0.4);
    doc.restore();

    doc.save();
    doc.translate(bottomRightX, bottomRightY);
    this.drawSkewedRectangle(
      doc,
      -280,
      100,
      35,
      10,
      5,
      20,
      5,
      accentColor,
      0.6,
    );
    doc.restore();

    doc.save();
    doc.translate(bottomRightX + 20, bottomRightY + 30);
    this.drawSkewedRectangle(
      doc,
      -250,
      90,
      35,
      5,
      10,
      5,
      20,
      primaryColor,
      0.9,
    );
    doc.restore();
  }

  private drawSkewedRectangle(
    // biome-ignore lint/correctness/noUndeclaredVariables: <explanation>
    doc: PDFKit.PDFDocument,
    width: number,
    height: number,
    skewAngle: number,
    _r1: number,
    _r2: number,
    _r3: number,
    _r4: number,
    fill: string,
    opacity: number,
  ): void {
    const skewFactor = Math.tan((skewAngle * Math.PI) / 180);
    const x0 = 0,
      y0 = 0,
      x1 = width,
      y1 = 0,
      x2 = width + height * skewFactor,
      y2 = height,
      x3 = height * skewFactor,
      y3 = height;

    doc.save().opacity(opacity).fillColor(fill);
    doc
      .moveTo(x0, y0)
      .lineTo(x1, y1)
      .lineTo(x2, y2)
      .lineTo(x3, y3)
      .closePath()
      .fill();
    doc.restore();
  }

  private drawHeader(
    // biome-ignore lint/correctness/noUndeclaredVariables: <explanation>
    doc: PDFKit.PDFDocument,
    width: number,
  ): void {
    const margin = 39;
    const ribbonWidth = 60;
    const ribbonX = width - margin - ribbonWidth;

    this.drawLogo(doc, margin, margin);
    const ribbonYOffset = 8;
    this.drawRibbon(doc, ribbonX, margin - ribbonYOffset);
  }

  private drawLogo(
    // biome-ignore lint/correctness/noUndeclaredVariables: <explanation>
    doc: PDFKit.PDFDocument,
    x: number,
    y: number,
  ): void {
    doc.save();
    doc.translate(x, y);
    doc.scale(0.8);
    const primaryColor = '#623de2',
      lightColor = '#9e74fb';
    doc
      .save()
      .fillColor(lightColor)
      .moveTo(19.17, 0)
      .lineTo(52.63, 0)
      .lineTo(31.94, 35)
      .lineTo(8.46, 35)
      .bezierCurveTo(1.92, 35, -2.14, 27.88, 1.19, 22.25)
      .lineTo(11.89, 4.15)
      .bezierCurveTo(13.41, 1.58, 16.18, 0, 19.17, 0)
      .closePath()
      .fill()
      .restore();
    doc
      .save()
      .fillColor(primaryColor)
      .moveTo(31.98, 35)
      .lineTo(55.45, 35)
      .bezierCurveTo(61.99, 35, 66.05, 42.12, 62.72, 47.75)
      .lineTo(52.02, 65.85)
      .bezierCurveTo(50.5, 68.42, 47.73, 70, 44.75, 70)
      .lineTo(11.28, 70)
      .closePath()
      .fill()
      .restore();
    doc.restore();
  }

  // biome-ignore lint/correctness/noUndeclaredVariables: <explanation>
  private drawRibbon(doc: PDFKit.PDFDocument, x: number, y: number): void {
    doc.save();
    doc.translate(x, y);
    const primaryColor = '#623de2',
      lightColor = '#9e74fb';
    doc
      .save()
      .fillColor(primaryColor)
      .opacity(0.8)
      .moveTo(30, 60)
      .lineTo(15, 70)
      .lineTo(18, 45)
      .quadraticCurveTo(30, 55, 42, 45)
      .lineTo(45, 70)
      .closePath()
      .fill()
      .restore();
    doc.save().fillColor(lightColor).circle(30, 30, 22).fill().restore();
    doc
      .save()
      .strokeColor('#FFFFFF')
      .opacity(0.5)
      .lineWidth(1)
      .circle(30, 30, 18)
      .stroke()
      .restore();
    doc.save().fillColor('#FFFFFF').opacity(0.7);
    const points = [
      [30, 18],
      [32, 26],
      [40, 26],
      [34, 31],
      [36, 39],
      [30, 34],
      [24, 39],
      [26, 31],
      [20, 26],
      [28, 26],
    ];
    doc.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++)
      doc.lineTo(points[i][0], points[i][1]);
    doc.closePath().fill().restore();
    doc.restore();
  }

  private drawCertificateContent(
    // biome-ignore lint/correctness/noUndeclaredVariables: <explanation>
    doc: PDFKit.PDFDocument,
    width: number,
    _height: number,
    certificate: Certificate,
    organizationName: string,
  ): void {
    const centerX = width / 2;
    let currentY = 105;

    doc
      .fontSize(42)
      .font('Helvetica-Bold')
      .fillColor('#623de2')
      .text('CERTIFICATE', 0, currentY, {
        align: 'center',
        width,
        characterSpacing: 3,
      });
    currentY += 50;

    doc
      .fontSize(20)
      .font('Helvetica-Bold')
      .fillColor('#623de2')
      .text('OF COMPLETION', 0, currentY, {
        align: 'center',
        width,
        characterSpacing: 2.5,
      });
    currentY += 35;

    const introLine = `${organizationName} proudly presents this certificate to`;
    doc
      .fontSize(15)
      .font('Helvetica')
      .fillColor('#495057')
      .text(introLine, 0, currentY, { align: 'center', width });
    currentY += 35;

    const maxNameWidth = width * 0.8;
    let nameFontSize = 38;
    doc.font('Times-Bold').fontSize(nameFontSize);

    while (
      doc.widthOfString(certificate.recipientName) > maxNameWidth &&
      nameFontSize > 14
    ) {
      nameFontSize--;
      doc.fontSize(nameFontSize);
    }
    doc
      .fontSize(nameFontSize)
      .fillColor('#212529')
      .text(certificate.recipientName, 0, currentY, { align: 'center', width });
    currentY += 50;

    const lineWidth = width * 0.6;
    doc
      .moveTo(centerX - lineWidth / 2, currentY)
      .lineTo(centerX + lineWidth / 2, currentY)
      .lineWidth(1)
      .strokeColor('#CED4DA')
      .stroke();
    currentY += 35;

    const issueDate = new Date(certificate.issuedAt).toLocaleDateString(
      'en-US',
      { year: 'numeric', month: 'long', day: 'numeric' },
    );
    const line1Prefix = 'for successfully completing the ';
    const line1Suffix = ' on';
    const courseTitle = certificate.courseTitle;
    const maxTextWidth = width * 0.85;

    let textFontSize = 15;
    let totalWidth = 0;

    do {
      doc.font('Helvetica').fontSize(textFontSize);
      const prefixWidth = doc.widthOfString(line1Prefix);
      doc.font('Helvetica-Bold');
      const titleWidth = doc.widthOfString(courseTitle);
      doc.font('Helvetica');
      const suffixWidth = doc.widthOfString(line1Suffix);
      totalWidth = prefixWidth + titleWidth + suffixWidth;

      if (totalWidth > maxTextWidth && textFontSize > 10) {
        textFontSize--;
      }
    } while (totalWidth > maxTextWidth && textFontSize > 10);

    const startXLine1 = centerX - totalWidth / 2;
    const lineGap = 5;

    doc
      .font('Helvetica')
      .fontSize(textFontSize)
      .fillColor('#495057')
      .text(line1Prefix, startXLine1, currentY, { continued: true, lineGap });
    doc
      .font('Helvetica-Bold')
      .fillColor('#212529')
      .text(courseTitle, { continued: true });
    doc.font('Helvetica').fillColor('#495057').text(line1Suffix);

    currentY += textFontSize + lineGap;
    doc
      .font('Helvetica')
      .fontSize(textFontSize)
      .fillColor('#495057')
      .text(issueDate, 0, currentY, { align: 'center', width });
  }

  private drawFooter(
    // biome-ignore lint/correctness/noUndeclaredVariables: <explanation>
    doc: PDFKit.PDFDocument,
    width: number,
    height: number,
    certificate: Certificate,
    instructors?: string,
  ): void {
    const centerX = width / 2;
    let footerY = height - 200;

    if (instructors) {
      const instructorLabel = (instructors || '').includes(',')
        ? 'Course Instructors'
        : 'Course Instructor';
      doc
        .fontSize(14)
        .font('Helvetica')
        .fillColor('#495057')
        .text(instructorLabel, 0, footerY, { align: 'center', width });
      footerY += 25;
      doc
        .fontSize(15)
        .font('Helvetica-Bold')
        .fillColor('#212529')
        .text(instructors, width * 0.1, footerY, {
          align: 'center',
          width: width * 0.8,
        });
      footerY += 75;
    } else {
      footerY += 50;
    }

    this.drawSeal(doc, centerX, footerY);

    const metaY = height - 45;
    const idMargin = 220;

    doc
      .fontSize(7)
      .font('Helvetica-Bold')
      .fillColor('#999999')
      .text('CERTIFICATE ID', idMargin, metaY, {
        align: 'left',
        characterSpacing: 0.5,
      });

    doc
      .fontSize(8)
      .font('Courier')
      .fillColor('#666666')
      .text(certificate.id, idMargin, metaY + 10);

    doc
      .fontSize(7)
      .font('Helvetica-Bold')
      .fillColor('#999999')
      .text('SERIAL NUMBER', 0, metaY, {
        width: width - idMargin,
        align: 'right',
        characterSpacing: 0.5,
      });

    doc
      .fontSize(8)
      .font('Courier')
      .fillColor('#666666')
      .text(certificate.serialNumber, 0, metaY + 10, {
        width: width - idMargin,
        align: 'right',
      });
  }

  // biome-ignore  lint/correctness/noUndeclaredVariables: <explanation>
  private drawSeal(doc: PDFKit.PDFDocument, x: number, y: number): void {
    doc.save();
    doc.translate(x, y);
    const size = 90,
      cx = 0,
      cy = 0,
      radius = size / 2,
      numTeeth = 48,
      outerRadius = radius * 0.98,
      innerRadius = radius * 0.86;
    const goldBright = '#FFF9C4',
      goldLight = '#FEEA9A',
      goldDark = '#FBC02D',
      goldBrown = '#C07B1A',
      goldDeep = '#8D580C';

    doc.moveTo(0, -outerRadius);
    for (let i = 0; i < numTeeth; i++) {
      const angle1 = ((i * 2) / numTeeth) * Math.PI * 2,
        angle2 = ((i * 2 + 1) / numTeeth) * Math.PI * 2;
      doc.lineTo(
        Math.sin(angle1) * outerRadius,
        -Math.cos(angle1) * outerRadius,
      );
      doc.lineTo(
        Math.sin(angle2) * innerRadius,
        -Math.cos(angle2) * innerRadius,
      );
    }
    doc.closePath().fillColor(goldDark).fillOpacity(0.8).fill();

    const circles = [
      { r: radius * 0.78, c: goldBrown, o: 0.4, w: 1.8 },
      { r: radius * 0.74, c: goldBright, o: 0.5, w: 0.8 },
      { r: radius * 0.66, c: goldLight, o: 0.6, fill: true },
      { r: radius * 0.52, c: goldDeep, o: 0.35, w: 1.5 },
      { r: radius * 0.36, c: '#000000', o: 0.05, fill: true },
    ];
    circles.forEach((c) => {
      if (c.fill)
        doc.circle(cx, cy, c.r).fillColor(c.c).fillOpacity(c.o).fill();
      else
        doc
          .circle(cx, cy, c.r)
          .strokeColor(c.c)
          .lineWidth(c.w || 1)
          .strokeOpacity(c.o)
          .stroke();
    });

    doc.restore();
  }
}
