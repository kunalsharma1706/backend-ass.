const express = require('express');
const { Pool } = require('pg');

const app = express();
app.use(express.json());

// Database Connection Config (Apne hisab se change karein)
const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'backend_assignment',
    password: 'your_password',
    port: 5432,
});

app.post('/api/v1/purchase', async (req, res) => {
    const { item_id } = req.body;
    const idempotencyKey = req.headers['idempotency-key'];

    if (!item_id) {
        return res.status(400).json({ error: "Missing item_id" });
    }
    if (!idempotencyKey) {
        return res.status(400).json({ error: "Missing Idempotency-Key header" });
    }

    try {
        // Step 1: Check Idempotency Key
        const duplicateCheck = await pool.query(
            'SELECT response_status, response_body FROM idempotency_keys WHERE idempotency_key = $1',
            [idempotencyKey]
        );

        if (duplicateCheck.rows.length > 0) {
            const cachedResponse = duplicateCheck.rows[0];
            return res.status(cachedResponse.response_status).json(cachedResponse.response_body);
        }

        // Step 2: Atomic Stock Decrement & Key Insertion inside a Transaction
        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            // Atomic update: Yeh step ensure karta hai ki concurrency me stock kabhi galat na ho
            const updateResult = await client.query(
                'UPDATE inventory SET stock_count = stock_count - 1 WHERE item_id = $1 AND stock_count >= 1 RETURNING stock_count',
                [item_id]
            );

            let status;
            let body;

            if (updateResult.rows.length === 0) {
                // Agar resource conflict/out of stock hai
                status = 409;
                body = { success: false, message: "Resource conflict: Item out of stock or does not exist." };
            } else {
                // Success
                status = 200;
                body = { success: true, message: "Purchase successful", remaining_stock: updateResult.rows[0].stock_count };
            }

            // Record the response for idempotency
            await client.query(
                'INSERT INTO idempotency_keys (idempotency_key, response_status, response_body) VALUES ($1, $2, $3)',
                [idempotencyKey, status, body]
            );

            await client.query('COMMIT');
            return res.status(status).json(body);

        } catch (txError) {
            await client.query('ROLLBACK');
            throw txError;
        } finally {
            client.release();
        }

    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));