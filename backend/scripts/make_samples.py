"""Creates the made-up evidence files in /samples. Run: python scripts/make_samples.py"""

from pathlib import Path

from reportlab.lib.pagesizes import A4
from reportlab.pdfgen.canvas import Canvas

SAMPLES = Path(__file__).resolve().parents[2] / "samples"

DOCUMENTS = {
    "1-return-receipt.pdf": (
        "Parcel shop receipt",
        ["Order: ORD-10482", "Tracking number: DEMO-7741-2093", "",
         "Parcel accepted for return to Nordlicht Outdoor.",
         "Contents declared by sender: Trail running shoes"],
    ),
    "2-delivery-confirmation.pdf": (
        "Delivery confirmation",
        ["Order: ORD-10482", "Tracking number: DEMO-7741-2093", "",
         "Delivered to Nordlicht Outdoor, returns department.", "Signed for by: K. Brandt"],
    ),
    "3-refund-confirmation.pdf": (
        "Refund confirmation",
        ["Merchant: Nordlicht Outdoor", "Order: ORD-10482", "",
         "Refund approved for Trail running shoes: €89.90",
         "The customer's invoice can be reduced by this amount."],
    ),
    "wrong-order-refund.pdf": (
        "Refund confirmation",
        ["Merchant: Nordlicht Outdoor", "Order: ORD-99999", "",
         "Refund approved for Rain jacket: €120.00"],
    ),
}  # fmt: skip


def main() -> None:
    SAMPLES.mkdir(exist_ok=True)
    for filename, (title, lines) in DOCUMENTS.items():
        canvas = Canvas(str(SAMPLES / filename), pagesize=A4, invariant=1)
        canvas.setTitle(title)
        canvas.setFont("Helvetica-Bold", 20)
        canvas.drawString(72, 760, title)
        canvas.setFont("Helvetica", 12)
        for index, line in enumerate(lines):
            canvas.drawString(72, 720 - index * 20, line)
        canvas.setFont("Helvetica-Oblique", 9)
        canvas.drawString(72, 60, "Made-up document for a software demo.")
        canvas.save()


if __name__ == "__main__":
    main()
