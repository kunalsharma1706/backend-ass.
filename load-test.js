const http = require('http');

const TOTAL_REQUESTS = 50;
const ITEM_ID = 'item-123';
const URL = 'http://localhost:3000/api/v1/purchase';

async function sendRequest(idempotencyKey) {
    return new Promise((resolve) => {
        const data = JSON.stringify({ item_id: ITEM_ID });
        
        const req = http.request(URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': data.length,
                'Idempotency-Key': idempotencyKey
            }
        }, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(body) }));
        });

        req.on('error', () => resolve({ status: 500, error: 'Network Error' }));
        req.write(data);
        req.end();
    });
}

async function runLoadTest() {
    console.log(`🚀 Starting Load Test with ${TOTAL_REQUESTS} concurrent requests...`);
    
    const promises = [];
    
    for (let i = 0; i < TOTAL_REQUESTS; i++) {
        // 50% unique keys honge aur 50% duplicate keys (idempotency test karne ke liye)
        const keyId = i % 2 === 0 ? i : i - 1; 
        const idempotencyKey = `test-key-batch-${keyId}`;
        
        promises.push(sendRequest(idempotencyKey));
    }

    const results = await Promise.all(promises);
    
    // Summary calculation
    const summary = results.reduce((acc, curr) => {
        acc[curr.status] = (acc[curr.status] || 0) + 1;
        return acc;
    }, {});

    console.log("\n📊 Load Test Results Summary:");
    console.log(summary);
}

runLoadTest();