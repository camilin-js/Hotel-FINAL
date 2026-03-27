using System;
using System.ComponentModel.DataAnnotations;

namespace Hotel.Models.Reportes
{
    public class OcupacionViewModel
    {
        public int TotalHabitaciones { get; set; }
        public int Disponibles { get; set; }
        public int Ocupadas { get; set; }
        public decimal PorcentajeOcupacion { get; set; }
        public DateTime FechaReporte { get; set; }
    }

    public class ReservasEstadoViewModel
    {
        public string EstadoReserva { get; set; }
        public int Total { get; set; }
    }

    public class FacturacionViewModel
    {
        public string EstadoPago { get; set; }
        public decimal MontoTotal { get; set; }
        public DateTime FechaImpreso { get; set; }
    }

    public class TopClientesViewModel
    {
        public string NombreCliente { get; set; }
        public string ApellidoCliente { get; set; }
        public decimal GastoTotal { get; set; }
        public int NumReservas { get; set; }
    }

    public class ServiciosViewModel
    {
        public string NombreServicio { get; set; }
        public string TipoServicio { get; set; }
        public int VecesSolicitado { get; set; }
        public decimal IngresoTotal { get; set; }
    }

    public class RendimientoAdminViewModel
    {
        public string NombreAdmin { get; set; }
        public decimal TotalFacturado { get; set; }
        public int ReservasGestionadas { get; set; }
        public int HabitacionesCreadas { get; set; }
    }

    public class HuespedesActualesViewModel
    {
        public string Nombre { get; set; }
        public string Apellido { get; set; }
        public int NumeroHabitacion { get; set; }
        public string TipoHabitacion { get; set; }
        public DateTime FechaInicio { get; set; }
        public DateTime FechaFin { get; set; }
    }

    public class MaestroViewModel
    {
        public string Cliente { get; set; }
        public string TipoHabitacion { get; set; }
        public string Administrador { get; set; }
        public int NumeroFactura { get; set; }
        public decimal TotalFactura { get; set; }
        public string EstadoReserva { get; set; }
    }
}