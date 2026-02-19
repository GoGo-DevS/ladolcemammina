from django.contrib import admin
from .models import Quote
from django.utils import timezone


@admin.register(Quote)
class QuoteAdmin(admin.ModelAdmin):
    list_display = ("created_at", "name", "event_type", "guests", "status", "email", "phone")
    list_filter = ("status", "event_type", "created_at")
    search_fields = ("name", "email", "phone", "message")
    ordering = ("-created_at",)
    list_editable = ("status",)
    date_hierarchy = "created_at"
    actions = ["mark_responded", "mark_closed"]

@admin.action(description="Marcar seleccionadas como RESPONDIDAS")
def mark_responded(self, request, queryset):
    queryset.update(status="respondida")

@admin.action(description="Marcar seleccionadas como CERRADAS")
def mark_closed(self, request, queryset):
    queryset.update(status="cerrada")


def age(self, obj):
    delta = timezone.now() - obj.created_at
    mins = int(delta.total_seconds() // 60)
    if mins < 60:
        return f"hace {mins} min"
    hours = mins // 60
    if hours < 24:
        return f"hace {hours} h"
    days = hours // 24
    return f"hace {days} d"
age.short_description = "Antigüedad"
