INSERT INTO characters (id, first_name, last_name, cash) VALUES
    (1, 'Test', 'Cash', 5000),
    (2, 'Test', 'Owner', 1000),
    (3, 'Test', 'Poor', 50);

INSERT INTO bank_accounts (bill_id, character_id, balance, bill_type) VALUES
    (1, 1, 400, 'main'),
    (2, 2, 700, 'main'),
    (3, 3, 0, 'main');
