from django.db import models


class Quote(models.Model):
    class Status(models.TextChoices):
        PENDIENTE = "pendiente", "Pendiente"
        RESPONDIDA = "respondida", "Respondida"
        CERRADA = "cerrada", "Cerrada"

    name = models.CharField("Nombre", max_length=80)
    email = models.EmailField("Email")
    phone = models.CharField("Teléfono", max_length=30, blank=True)

    event_type = models.CharField("Tipo de evento", max_length=30, blank=True)
    date = models.DateField("Fecha", null=True, blank=True)
    guests = models.PositiveIntegerField("N° invitados", null=True, blank=True)

    message = models.TextField("Mensaje", blank=True)

    status = models.CharField(
        "Estado",
        max_length=15,
        choices=Status.choices,
        default=Status.PENDIENTE,
        db_index=True,
    )

    created_at = models.DateTimeField("Creado", auto_now_add=True)
    updated_at = models.DateTimeField("Actualizado", auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Cotización"
        verbose_name_plural = "Cotizaciones"

    def __str__(self):
        return f"#{self.id} {self.name} - {self.event_type}"
