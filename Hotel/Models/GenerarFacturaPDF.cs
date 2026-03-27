using System;
using System.IO;
using System.Linq;
using System.Data.Entity;
using iTextSharp.text;
using iTextSharp.text.pdf;
using Hotel;

namespace Hotel
{
    public class GenerarFacturaPDF
    {
        private static readonly BaseColor AzulOscuro = new BaseColor(42, 53, 67);
        private static readonly BaseColor AzulClaro = new BaseColor(60, 141, 255);
        private static readonly BaseColor GrisClaro = new BaseColor(245, 246, 250);
        private static readonly BaseColor ColorTextoPrincipal = new BaseColor(255, 255, 255);
        private static readonly BaseColor ColorTextoContenido = new BaseColor(50, 50, 50);
        private static readonly BaseColor BorderColor = new BaseColor(180, 180, 180);

        private static readonly Font FontTitulo = FontFactory.GetFont("Helvetica", 24, Font.BOLD, ColorTextoPrincipal);
        private static readonly Font FontEncabezado = FontFactory.GetFont("Helvetica", 14, Font.BOLD, ColorTextoPrincipal);
        private static readonly Font FontDetalleBlanco = FontFactory.GetFont("Helvetica", 10, Font.NORMAL, ColorTextoPrincipal);
        private static readonly Font FontDetalleNegro = FontFactory.GetFont("Helvetica", 10, Font.NORMAL, ColorTextoContenido);
        private static readonly Font FontFacturadoA = FontFactory.GetFont("Helvetica", 12, Font.BOLD, ColorTextoPrincipal);
        private static readonly Font FontTablaHeader = FontFactory.GetFont("Helvetica", 11, Font.BOLD, ColorTextoContenido);
        private static readonly Font FontTablaTotal = FontFactory.GetFont("Helvetica", 12, Font.BOLD, ColorTextoContenido);
        private static readonly Font FontTablaTotalMayor = FontFactory.GetFont("Helvetica", 16, Font.BOLD, ColorTextoContenido);

        private const int BOTTOM_BORDER = 2;
        private const int TOP_BORDER = 1;

        public byte[] GenerarPDF(int reservaId)
        {
            using (var db = new HOTEL0Entities())
            {
                var reserva = db.Reserva
                    .Include(r => r.Habitacion)
                    .Include(r => r.Factura)
                    .Include(r => r.Usuario)
                    .Include(r => r.Reserva_Servicio.Select(rs => rs.Servicio))
                    .FirstOrDefault(r => r.id_reserva == reservaId);

                if (reserva == null)
                    throw new Exception("Reserva no encontrada.");

                var factura = reserva.Factura.FirstOrDefault();
                var usuario = reserva.Usuario;
                var habitacion = reserva.Habitacion;

                int noches = (reserva.fecha_fin_reserva - reserva.fecha_ini_reserva).Days;
                decimal precioNoche = habitacion != null ? habitacion.precio_habitacion : 0;
                decimal subtotal = precioNoche * noches;
                decimal serviciosTotal = reserva.Reserva_Servicio != null
                    ? reserva.Reserva_Servicio.Sum(rs => rs.precio_unitario * rs.cantidad)
                    : 0;
                decimal subtotalConServicios = subtotal + serviciosTotal;
                decimal iva = Math.Round(subtotalConServicios * 0.19m, 2);
                decimal total = subtotalConServicios + iva;

                string clienteNombre = usuario != null
                    ? $"{usuario.nombre_usuario} {usuario.apellido_usuario}".Trim()
                    : "Cliente";
                string clienteCorreo = usuario?.correo_usuario ?? "";
                string clienteDocumento = usuario != null
                    ? $"{usuario.tipo_id_usuario} {usuario.numero_id_usuario}".Trim()
                    : "";
                string clienteTelefono = usuario?.telefono_usuario ?? "";

                string habitacionNombre = habitacion?.tipo_habitacion ?? "Habitación";
                string numeroFactura = $"FAC-{DateTime.Now:yyyy}-{reserva.id_reserva:D5}";
                string codigoReserva = $"RES-{reserva.id_reserva}";
                string fechaEmision = DateTime.Now.ToString("dd 'de' MMMM 'de' yyyy", new System.Globalization.CultureInfo("es-CO"));
                string metodoPago = "Tarjeta de Crédito/Débito";
                string estadoPago = factura?.estado_pago ?? "Pagado";

                using (MemoryStream ms = new MemoryStream())
                {
                    Document doc = new Document(PageSize.LETTER, 40, 40, 40, 40);
                    PdfWriter writer = PdfWriter.GetInstance(doc, ms);
                    doc.Open();

                    PdfPTable headerTable = new PdfPTable(2);
                    headerTable.WidthPercentage = 100;
                    headerTable.SetWidths(new float[] { 70, 30 });
                    headerTable.SpacingAfter = 15f;
                    headerTable.DefaultCell.Border = Rectangle.NO_BORDER;
                    headerTable.DefaultCell.Padding = 0;

                    PdfPCell cellLeft = new PdfPCell() { Border = Rectangle.NO_BORDER, Padding = 15, BackgroundColor = AzulOscuro };
                    var logoPhrase = new Phrase();
                    logoPhrase.Add(new Chunk("H", FontFactory.GetFont(BaseFont.HELVETICA, 20, Font.BOLD, ColorTextoPrincipal)));
                    logoPhrase.Add(new Chunk(" Hotelapp", FontFactory.GetFont("Helvetica", 20, Font.BOLD, ColorTextoPrincipal)));
                    cellLeft.AddElement(new Paragraph(logoPhrase));
                    cellLeft.AddElement(new Paragraph("Tu estancia, nuestra prioridad", FontDetalleBlanco));
                    cellLeft.AddElement(new Paragraph("\n"));
                    cellLeft.AddElement(new Paragraph("Calle 123 #45-67, Bogotá, Colombia", FontDetalleBlanco));
                    cellLeft.AddElement(new Paragraph("+57 (1) 234-5678", FontDetalleBlanco));
                    cellLeft.AddElement(new Paragraph("contacto@hotelapp.com", FontDetalleBlanco));
                    headerTable.AddCell(cellLeft);

                    PdfPCell cellRight = new PdfPCell() { Border = Rectangle.NO_BORDER, Padding = 15, BackgroundColor = AzulOscuro };
                    cellRight.HorizontalAlignment = Element.ALIGN_RIGHT;
                    cellRight.AddElement(new Paragraph("FACTURA", FontEncabezado));
                    cellRight.AddElement(new Paragraph("\n"));
                    cellRight.AddElement(new Paragraph("N°: " + numeroFactura, FontDetalleBlanco));
                    cellRight.AddElement(new Paragraph("Fecha: " + fechaEmision, FontDetalleBlanco));
                    headerTable.AddCell(cellRight);
                    doc.Add(headerTable);

                    PdfPTable metaTable = new PdfPTable(2);
                    metaTable.WidthPercentage = 100;
                    metaTable.SetWidths(new float[] { 50, 50 });
                    metaTable.SpacingBefore = 10f;
                    metaTable.SpacingAfter = 15f;

                    PdfPCell metaCellLeft = new PdfPCell() { Border = BOTTOM_BORDER, BorderColor = BorderColor, Padding = 8 };
                    metaCellLeft.AddElement(new Paragraph("Estado", FontTablaHeader));
                    metaCellLeft.AddElement(new Paragraph(estadoPago, FontDetalleNegro));
                    metaTable.AddCell(metaCellLeft);

                    PdfPCell metaCellRight = new PdfPCell() { Border = BOTTOM_BORDER, BorderColor = BorderColor, Padding = 8 };
                    metaCellRight.AddElement(new Paragraph("Código de Reserva", FontTablaHeader));
                    metaCellRight.AddElement(new Paragraph(codigoReserva, FontDetalleNegro));
                    metaTable.AddCell(metaCellRight);

                    PdfPCell metaCellLeft2 = new PdfPCell() { Border = BOTTOM_BORDER, BorderColor = BorderColor, Padding = 8 };
                    metaCellLeft2.AddElement(new Paragraph("Método de Pago", FontTablaHeader));
                    metaCellLeft2.AddElement(new Paragraph(metodoPago, FontDetalleNegro));
                    metaTable.AddCell(metaCellLeft2);

                    PdfPCell metaCellRight2 = new PdfPCell() { Border = BOTTOM_BORDER, BorderColor = BorderColor, Padding = 8 };
                    metaCellRight2.AddElement(new Paragraph("Fecha de Entrada", FontTablaHeader));
                    metaCellRight2.AddElement(new Paragraph(reserva.fecha_ini_reserva.ToString("dd/MM/yyyy"), FontDetalleNegro));
                    metaTable.AddCell(metaCellRight2);

                    doc.Add(metaTable);

                    PdfPTable clientTable = new PdfPTable(1);
                    clientTable.WidthPercentage = 100;
                    clientTable.SpacingBefore = 10f;
                    clientTable.SpacingAfter = 15f;
                    PdfPCell clientCell = new PdfPCell() { Border = Rectangle.NO_BORDER, BackgroundColor = AzulOscuro, Padding = 10, PaddingBottom = 15 };
                    clientCell.AddElement(new Paragraph("Datos del Huésped:", FontDetalleBlanco));
                    clientCell.AddElement(new Paragraph(clienteNombre, FontFacturadoA));
                    clientCell.AddElement(new Paragraph("Doc: " + clienteDocumento, FontDetalleBlanco));
                    clientCell.AddElement(new Paragraph(clienteCorreo, FontDetalleBlanco));
                    clientCell.AddElement(new Paragraph(clienteTelefono, FontDetalleBlanco));
                    clientTable.AddCell(clientCell);
                    doc.Add(clientTable);

                    PdfPTable tabla = new PdfPTable(4);
                    tabla.WidthPercentage = 100;
                    tabla.SetWidths(new float[] { 40, 15, 20, 25 });
                    tabla.SpacingBefore = 15f;
                    tabla.SpacingAfter = 5f;

                    PdfPCell cellHeader(string text, int align = Element.ALIGN_LEFT)
                    {
                        return new PdfPCell(new Phrase(text, FontTablaHeader))
                        {
                            Border = BOTTOM_BORDER,
                            BorderColor = BorderColor,
                            Padding = 8,
                            HorizontalAlignment = align,
                            VerticalAlignment = Element.ALIGN_MIDDLE
                        };
                    }

                    tabla.AddCell(cellHeader("Descripción", Element.ALIGN_LEFT));
                    tabla.AddCell(cellHeader("Cantidad", Element.ALIGN_CENTER));
                    tabla.AddCell(cellHeader("Precio Unit.", Element.ALIGN_RIGHT));
                    tabla.AddCell(cellHeader("Total", Element.ALIGN_RIGHT));

                    Font fontRow = FontFactory.GetFont("Helvetica", 10, Font.NORMAL, ColorTextoContenido);

                    PdfPCell c1 = new PdfPCell(new Phrase($"{habitacionNombre}\nCheck-in: {reserva.fecha_ini_reserva:dd/MM/yyyy} | Check-out: {reserva.fecha_fin_reserva:dd/MM/yyyy}", fontRow))
                    {
                        Border = Rectangle.NO_BORDER,
                        Padding = 5,
                        PaddingLeft = 0
                    };
                    PdfPCell c2 = new PdfPCell(new Phrase($"{noches} noche{(noches > 1 ? "s" : "")}", fontRow))
                    {
                        Border = Rectangle.NO_BORDER,
                        HorizontalAlignment = Element.ALIGN_CENTER,
                        Padding = 5
                    };
                    PdfPCell c3 = new PdfPCell(new Phrase($"${precioNoche:N0}/noche", fontRow))
                    {
                        Border = Rectangle.NO_BORDER,
                        HorizontalAlignment = Element.ALIGN_RIGHT,
                        Padding = 5
                    };
                    PdfPCell c4 = new PdfPCell(new Phrase($"${subtotal:N0}", fontRow))
                    {
                        Border = Rectangle.NO_BORDER,
                        HorizontalAlignment = Element.ALIGN_RIGHT,
                        Padding = 5
                    };

                    tabla.AddCell(c1);
                    tabla.AddCell(c2);
                    tabla.AddCell(c3);
                    tabla.AddCell(c4);

                    if (reserva.Reserva_Servicio != null && reserva.Reserva_Servicio.Any())
                    {
                        foreach (var servicio in reserva.Reserva_Servicio)
                        {
                            string nombreServicio = servicio.Servicio?.nombre_servicio ?? "Servicio";
                            decimal precioUnit = servicio.precio_unitario;
                            int cantidad = servicio.cantidad;
                            decimal totalServicio = precioUnit * cantidad;

                            PdfPCell cs1 = new PdfPCell(new Phrase(nombreServicio + "\nServicio adicional", fontRow))
                            {
                                Border = Rectangle.NO_BORDER,
                                Padding = 5,
                                PaddingLeft = 0
                            };
                            PdfPCell cs2 = new PdfPCell(new Phrase(cantidad.ToString(), fontRow))
                            {
                                Border = Rectangle.NO_BORDER,
                                HorizontalAlignment = Element.ALIGN_CENTER,
                                Padding = 5
                            };
                            PdfPCell cs3 = new PdfPCell(new Phrase($"${precioUnit:N0}", fontRow))
                            {
                                Border = Rectangle.NO_BORDER,
                                HorizontalAlignment = Element.ALIGN_RIGHT,
                                Padding = 5
                            };
                            PdfPCell cs4 = new PdfPCell(new Phrase($"${totalServicio:N0}", fontRow))
                            {
                                Border = Rectangle.NO_BORDER,
                                HorizontalAlignment = Element.ALIGN_RIGHT,
                                Padding = 5
                            };

                            tabla.AddCell(cs1);
                            tabla.AddCell(cs2);
                            tabla.AddCell(cs3);
                            tabla.AddCell(cs4);
                        }
                    }

                    doc.Add(tabla);

                    PdfPTable totalesWrapper = new PdfPTable(2);
                    totalesWrapper.WidthPercentage = 100;
                    totalesWrapper.SetWidths(new float[] { 50, 50 });
                    totalesWrapper.DefaultCell.Border = Rectangle.NO_BORDER;
                    totalesWrapper.DefaultCell.Padding = 0;
                    totalesWrapper.SpacingAfter = 15f;

                    PdfPCell emptyCell = new PdfPCell() { Border = Rectangle.NO_BORDER, Padding = 0 };
                    totalesWrapper.AddCell(emptyCell);

                    PdfPTable tablaTotales = new PdfPTable(2);
                    tablaTotales.WidthPercentage = 100;
                    tablaTotales.SetWidths(new float[] { 60, 40 });
                    tablaTotales.HorizontalAlignment = Element.ALIGN_RIGHT;

                    AddTotalRow(tablaTotales, "Subtotal:", $"${subtotalConServicios:N0}", FontDetalleNegro);
                    AddTotalRow(tablaTotales, "IVA (19%):", $"${iva:N0}", FontDetalleNegro);
                    AddTotalRow(tablaTotales, "Total:", $"${total:N0}", FontTablaTotalMayor, TOP_BORDER);

                    PdfPCell totalesCell = new PdfPCell(tablaTotales) { Border = Rectangle.NO_BORDER, Padding = 0 };
                    totalesWrapper.AddCell(totalesCell);
                    doc.Add(totalesWrapper);

                    PdfPTable footerAgradecimiento = new PdfPTable(1);
                    footerAgradecimiento.WidthPercentage = 100;
                    footerAgradecimiento.SpacingBefore = 20f;
                    PdfPCell finalCell = new PdfPCell() { Border = Rectangle.NO_BORDER, BackgroundColor = GrisClaro, Padding = 10, HorizontalAlignment = Element.ALIGN_CENTER };
                    finalCell.AddElement(new Paragraph("Gracias por elegir Hotelapp. ¡Espero brindarte una estancia memorable!", FontDetalleNegro));
                    footerAgradecimiento.AddCell(finalCell);
                    doc.Add(footerAgradecimiento);

                    PdfPTable footerIcons = new PdfPTable(3);
                    footerIcons.WidthPercentage = 100;
                    footerIcons.SetWidths(new float[] { 33, 34, 33 });
                    footerIcons.SpacingBefore = 20f;

                    PdfPCell IconCell(string emoji, string text)
                    {
                        var phrase = new Phrase();
                        phrase.Add(new Chunk(emoji, FontFactory.GetFont(BaseFont.HELVETICA, 12, Font.BOLD, AzulClaro)));
                        phrase.Add(new Chunk(" " + text, FontDetalleNegro));
                        return new PdfPCell(phrase) { Border = Rectangle.NO_BORDER, HorizontalAlignment = Element.ALIGN_CENTER };
                    }

                    footerIcons.AddCell(IconCell("✓", "Procesamiento Seguro"));
                    footerIcons.AddCell(IconCell("✓", "Garantía de Calidad"));
                    footerIcons.AddCell(IconCell("✓", "Soporte 24/7"));
                    doc.Add(footerIcons);

                    PdfPTable footerLegal = new PdfPTable(1);
                    footerLegal.WidthPercentage = 100;
                    footerLegal.SpacingBefore = 30f;
                    PdfPCell legalCell = new PdfPCell() { Border = Rectangle.NO_BORDER, HorizontalAlignment = Element.ALIGN_CENTER };
                    legalCell.AddElement(new Paragraph($"Esta factura es un documento oficial. © {DateTime.Now.Year} Hotelapp S.A.S. Todos los derechos reservados.", FontFactory.GetFont("Helvetica", 8, Font.NORMAL, ColorTextoContenido)));
                    footerLegal.AddCell(legalCell);
                    doc.Add(footerLegal);

                    doc.Close();
                    return ms.ToArray();
                }
            }
        }

        private void AddTotalRow(PdfPTable tablaTotales, string label, string value, Font font, int border = Rectangle.NO_BORDER)
        {
            PdfPCell labelCell = new PdfPCell(new Phrase(label, font))
            {
                Border = border,
                BorderColor = BorderColor,
                Padding = 3,
                HorizontalAlignment = Element.ALIGN_RIGHT,
                VerticalAlignment = Element.ALIGN_MIDDLE,
            };
            PdfPCell valueCell = new PdfPCell(new Phrase(value, font))
            {
                Border = border,
                BorderColor = BorderColor,
                Padding = 3,
                HorizontalAlignment = Element.ALIGN_RIGHT,
                VerticalAlignment = Element.ALIGN_MIDDLE,
            };

            tablaTotales.AddCell(labelCell);
            tablaTotales.AddCell(valueCell);
        }
    }
}
