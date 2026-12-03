// Shot definitions for the landing-page screenshots, run by help-screenshots.mjs (SHOTS_MODULE) against the
// Demo API collection from landing-demo.mjs. All shots share one app session, in this order, so state carries over
// from earlier shots. Nothing here saves the collection.
const ready = async (h) => { await h.waitFor('li[role="treeitem"]'); await h.sleep(500); };
// park the pointer on empty editor space so no tooltip or hover state lands in the image
const park = async (h) => { await h.clickAt(900, 800); await h.sleep(400); };

export const shots = [
    {
        // runs the orders folder: two requests pass, get-order fails its schema check
        name: 'run-results',
        run: async (h) => {
            await ready(h);
            await h.rightClick('orders');
            await h.click('play_arrow');
            await h.waitFor('Run finished', 40000);
            await h.click('History');
            await h.sleep(1500);
            await h.click('folder:orders');
            await h.sleep(1500);
            // select the failing case and show why it failed
            await h.click('get-order');
            await h.sleep(800);
            await h.click('Validation');
            await h.sleep(800);
            await h.shot('run-results');
        }
    },
    {
        // the whole window: a request sent and its response showing
        name: 'hero',
        run: async (h) => {
            await ready(h);
            await h.click('get-user.frreq');
            await h.waitFor('.send');
            await h.click('.send');
            await h.waitFor('200 OK', 20000);
            await park(h);
            await h.shot('hero');
        }
    },
    {
        name: 'request-editor',
        run: async (h) => {
            await ready(h);
            await h.click('create-order.frreq');
            await h.waitFor('.send');
            await h.click('JSON'); // the request's Body tab (the response pane has its own 'Body')
            await park(h);
            await h.shot('request-editor');
        }
    },
    {
        name: 'validation',
        run: async (h) => {
            await ready(h);
            await h.click('get-user.frreq');
            await h.click('Validation');
            await h.sleep(500);
            await h.press('Enter', { ctrl: true });
            await h.waitFor('.fr-pill[data-level="ok"]', 30000);
            await park(h);
            await h.shot('validation');
        }
    },
    {
        name: 'environments-secrets',
        run: async (h) => {
            await ready(h);
            // the Secrets row under the demo environment (the tree layout is fixed at this viewport)
            await h.clickAt(145, 358);
            await h.sleep(800);
            await h.shot('environments-secrets');
        }
    },
    {
        // just the explorer column: collection settings, the environment and both folders expanded
        name: 'collection-tree',
        run: async (h) => {
            await ready(h);
            await park(h);
            await h.shot('collection-tree', { clip: { x: 0, y: 40, width: 261, height: 620 } });
        }
    }
];
