<?php
require __DIR__ . '/lib.php';
[$name, $email, $phone] = person();
$message = field('message', '/^.{10,4000}$/su', true);
save('messages.csv', compact('name', 'email', 'phone', 'message'), 'New website enquiry');
done(true);
