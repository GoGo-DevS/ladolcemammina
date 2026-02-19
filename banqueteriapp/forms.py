from django import forms
from django.core.exceptions import ValidationError
from datetime import date, timedelta
import re

EVENT_CHOICES = [
    ("", "Selecciona un tipo"),
    ("Matrimonio", "Matrimonio"),
    ("Cumpleaños", "Cumpleaños"),
    ("Evento corporativo", "Evento corporativo"),
    ("Bautizo / Primera comunión", "Bautizo / Primera comunión"),
    ("Graduación", "Graduación"),
    ("Otro", "Otro"),
]

PHONE_RE = re.compile(r"^\+?56\s?9\s?\d{4}\s?\d{4}$")

class QuoteForm(forms.Form):
    name = forms.CharField(
        label="Nombre",
        max_length=80,
        required=True,
        error_messages={"required": "Por favor ingresa nombre y apellido."},
    )
    email = forms.EmailField(
        label="Email",
        required=True,
        error_messages={"required": "Ingresa tu correo.", "invalid": "Ingresa un correo válido (ej: nombre@dominio.com)."},
    )
    phone = forms.CharField(
        label="Teléfono",
        max_length=20,
        required=True,
        error_messages={"required": "Ingresa tu teléfono."},
    )
    event_type = forms.ChoiceField(
        label="Tipo de evento",
        choices=EVENT_CHOICES,
        required=True,
        error_messages={"required": "Selecciona un tipo de evento."},
    )
    date = forms.DateField(
        label="Fecha",
        required=True,
        error_messages={"required": "Selecciona una fecha."},
        widget=forms.DateInput(attrs={"type": "date"}),
    )
    guests = forms.IntegerField(
        label="N° de invitados",
        required=True,
        min_value=1,
        max_value=500,
        error_messages={
            "required": "Indica la cantidad de invitados.",
            "min_value": "Debe ser al menos 1 invitado.",
            "max_value": "Máximo 500 invitados. Si es más, indícalo en el mensaje.",
            "invalid": "Ingresa un número válido de invitados.",
        },
    )
    message = forms.CharField(
        label="Cuéntanos lo que necesitas",
        required=True,
        min_length=10,
        widget=forms.Textarea,
        error_messages={"required": "Cuéntanos lo que necesitas (este campo es obligatorio)."},
    )

    def clean_name(self):
        v = (self.cleaned_data.get("name") or "").strip()
        if " " not in v:
            raise ValidationError("Debe incluir nombre y apellido.")
        return v

    def clean_phone(self):
        v = (self.cleaned_data.get("phone") or "").strip()
        if not PHONE_RE.match(v):
            raise ValidationError("Teléfono inválido. Usa formato +56 9 1234 5678.")
        return v

    def clean_date(self):
        v = self.cleaned_data.get("date")
        if not v:
            return v
        min_d = date.today() + timedelta(days=5)
        if v < min_d:
            raise ValidationError("La fecha debe ser con al menos 5 días de anticipación.")
        return v
