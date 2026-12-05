<?php
require __DIR__ . '/lib.php';
[$name, $email, $phone] = person();
$order = field('order', '/^BSM[0-9A-Z]{4,16}$/');
$item = field('item', '/^[a-z]{2,20}$/');
$utr = field('utr', '/^\d{12}$/');

// Price always comes from the server catalogue, never from the browser.
$catalog = json_decode(file_get_contents(__DIR__ . '/data/catalog.json'), true);
$found = null;
foreach (array_merge([$catalog['course']], $catalog['books']) as $p) if ($p['id'] === $item) $found = $p;
if (!$found || $found['price'] <= 0) done(false, 'unknown item', 422);

$product = $found['title'];
$amount = (string) $found['price'];
$status = 'UNVERIFIED - check UTR and amount in PhonePe before delivering';
save('orders.csv', compact('order', 'product', 'amount', 'utr', 'name', 'email', 'phone', 'status'), "New order $order (unverified)");
done(true);
