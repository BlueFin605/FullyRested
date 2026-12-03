// Fictional "Demo API" collection and its local server, for the landing-page screenshots.
// Nothing here is real: every value is invented and the server only answers on localhost.
import { createServer } from 'node:http';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const DEMO_PORT = 4010;
let n = 0;
const id = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
const authInherit = () => ({
    authentication: 'inherit',
    awsSig: { signUrl: false, accessKey: '', secretKey: '', sessionToken: '', awsRegion: 'eu-central-1', serviceName: '' },
    basicAuth: { userName: '', password: '' },
    bearerToken: { token: '' }
});
const kv = (key, value) => ({ key, value, active: true, id: id() });
const variable = (name, value) => ({ variable: name, value, active: true, id: id() });
const codeCheck = (httpCode) => ({ type: 'ResponseCode', headers: [], body: 'None', httpCode });
const schemaCheck = (schema) => ({
    type: 'Body', headers: [], body: 'JsonSchema', httpCode: 200,
    jsonSchema: { schema: JSON.stringify(schema, null, 2) + '\n' }
});

function request({ name, verb = 'get', url, parameters = [], headers = [], body, validation }) {
    return {
        id: id(), name, verb, protocol: 'http', url, headers, parameters,
        body: body ? { contentType: 'application/json', body: JSON.stringify(body, null, 2) } : { contentType: 'none' },
        authentication: authInherit(), runs: [], validation
    };
}

const userSchema = {
    $schema: 'https://json-schema.org/draft/2020-12/schema', type: 'object',
    required: ['id', 'name', 'email'],
    properties: { id: { type: 'integer' }, name: { type: 'string' }, email: { type: 'string' } }
};
// the demo server returns total as a string, so this schema makes get-order the failing request
const orderSchema = {
    $schema: 'https://json-schema.org/draft/2020-12/schema', type: 'object',
    required: ['id', 'total'],
    properties: { id: { type: 'integer' }, total: { type: 'number' } }
};

export function writeDemoCollection(dir) {
    const files = {
        'users/list-users.frreq': request({ name: 'list-users', url: '{{baseUrl}}/users', parameters: [kv('page', '1'), kv('limit', '25')], validation: codeCheck(200) }),
        'users/get-user.frreq': request({ name: 'get-user', url: '{{baseUrl}}/users/{{userId}}', validation: schemaCheck(userSchema) }),
        'users/create-user.frreq': request({
            name: 'create-user', verb: 'post', url: '{{baseUrl}}/users', headers: [kv('content-type', 'application/json')],
            body: { name: 'Ada Example', email: 'ada@example.com' }, validation: codeCheck(201)
        }),
        'users/delete-user.frreq': request({ name: 'delete-user', verb: 'delete', url: '{{baseUrl}}/users/{{userId}}', validation: codeCheck(204) }),
        'orders/list-orders.frreq': request({ name: 'list-orders', url: '{{baseUrl}}/orders', parameters: [kv('status', 'open')], validation: codeCheck(200) }),
        'orders/create-order.frreq': request({
            name: 'create-order', verb: 'post', url: '{{baseUrl}}/orders', headers: [kv('content-type', 'application/json')],
            body: { customerId: 1, items: [{ sku: 'WIDGET-1', quantity: 2 }], currency: 'NZD' }, validation: codeCheck(201)
        }),
        'orders/get-order.frreq': request({ name: 'get-order', url: '{{baseUrl}}/orders/{{orderId}}', validation: schemaCheck(orderSchema) })
    };
    const folder = (vars) => ({
        folderId: id(), variables: vars, secrets: [], auth: authInherit(), headers: []
    });
    files['users/folder.frfolder'] = folder([variable('userId', '1')]);
    files['orders/folder.frfolder'] = folder([variable('orderId', '1001')]);
    files['Demo API.frcol'] = {
        collectionGuid: id(),
        collectionEnvironment: {
            name: '', id: '',
            variables: [variable('baseUrl', `http://localhost:${DEMO_PORT}`)],
            secrets: [{ $secret: 'apiKey', active: true, id: id() }],
            auth: authInherit(), headers: []
        },
        environments: [{
            name: 'demo', id: '5a1c0000-0000-4000-8000-000000000001',
            variables: [variable('baseUrl', `http://localhost:${DEMO_PORT}`), variable('region', 'nz-demo')],
            secrets: [{ $secret: 'apiKey', active: true, id: id() }],
            auth: authInherit(), headers: []
        }],
        selectedEnvironmentId: '5a1c0000-0000-4000-8000-000000000001'
    };
    for (const [rel, doc] of Object.entries(files)) {
        const file = path.join(dir, rel);
        mkdirSync(path.dirname(file), { recursive: true });
        writeFileSync(file, JSON.stringify(doc, null, 4));
    }
    return path.join(dir, 'Demo API.frcol');
}

export function startDemoServer(port = DEMO_PORT) {
    const json = (res, status, body) => {
        res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
        res.end(body === undefined ? undefined : JSON.stringify(body, null, 2));
    };
    const user = (i) => ({ id: i, name: ['Ada Example', 'Grace Sample', 'Linus Demo'][i - 1] || `User ${i}`, email: `user${i}@example.com` });
    const server = createServer((req, res) => {
        const { pathname } = new URL(req.url, 'http://localhost');
        const m = req.method;
        req.resume();
        if (m === 'GET' && pathname === '/users') return json(res, 200, { page: 1, users: [user(1), user(2), user(3)] });
        if (m === 'GET' && /^\/users\/\d+$/.test(pathname)) return json(res, 200, user(Number(pathname.split('/')[2])));
        if (m === 'POST' && pathname === '/users') return json(res, 201, { ...user(4), name: 'Ada Example', email: 'ada@example.com' });
        if (m === 'DELETE' && /^\/users\/\d+$/.test(pathname)) return json(res, 204);
        if (m === 'GET' && pathname === '/orders') return json(res, 200, { orders: [{ id: 1001, total: 42.5 }, { id: 1002, total: 19 }] });
        if (m === 'POST' && pathname === '/orders') return json(res, 201, { id: 1003, status: 'open' });
        if (m === 'GET' && /^\/orders\/\d+$/.test(pathname)) return json(res, 200, { id: Number(pathname.split('/')[2]), total: '42.50', currency: 'NZD' });
        return json(res, 404, { error: 'not found' });
    });
    return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, '127.0.0.1', () => resolve(server));
    });
}
