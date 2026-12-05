# BS Market (BlueSky Market) — bsmarket.shop

Static website with a small PHP backend (Hostinger shared hosting).

- Prices, book list and UPI ID: `data/catalog.json`
- `order.php` / `contact.php` save to `../bsmarket-data/` (outside the web root) and email `support@bsmarket.shop`
- UPI payments are verified manually. A submitted UTR is not proof of payment.
- Full paid PDFs are deliberately **not** in this public repository; only previews and one free book.

Local run: `php -S localhost:8000`
