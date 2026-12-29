#!/usr/bin/env python3
"""Unit tests for src/42-product-schema.js. Run: python3 tests/product_schema_test.py
Serves small made-up product pages on this computer and opens them in headless Chrome. Never touches the live shop."""
import copy, html, http.server, json, os, re, shutil, subprocess, sys, tempfile, threading
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = next((c for c in (os.environ.get('CHROME'), '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
                           shutil.which('google-chrome'), shutil.which('chromium')) if c and os.path.exists(c)), None)
PID = '111222333'
LANTERN = '/products/alr-ridged-aluminium-lantern-roof-1m-x-2m/' + PID


def image(n, **kw):
    return dict({'url': '/product-images/P%s.jpg/900%s' % (n, n), 'is_placeholder_image': False}, **kw)


PRODUCT = {
    'product_id': PID, 'images': [image(1), image(2), image(1)],
    'specification_group': [{'name': 'S', 'attributes': [
        {'name': 'uValue (Overall)', 'value': '1.0 w/m2k'}, {'name': 'Minimum Upstand Thickness', 'value': '70mm'},
        {'name': 'Recomended Upstand Height', 'value': '150mm'}, {'name': 'Requires Assembly', 'value': 'Yes'},
        {'name': 'Glass Thickness', 'value': '28mm'}]}],
    'variants': [{'variant_id': '9', 'sku': 'ABC-1000-2000', 'options': [
        {'name': 'Width (mm)', 'value': '1000'}, {'name': 'Length (mm)', 'value': '2000'}, {'name': 'Style', 'value': 'Ridged'}]}]}
ZOHO = [{'@type': 'Organization'}, {'@type': 'BreadcrumbList'}]
ZOHO_FULL = ZOHO + [{'@type': 'Product', 'name': 'Zoho'}]
PRICE = '<span data-zs-selling-price="1601.58" data-zs-currency-code="GBP"></span>'
IMGS = ''.join('<img src="/product-images/P%s.jpg/900%s/%s?storefront_domain=x">' % t for t in ((1, 1, '400x400'), (1, 1, '800x800'), (2, 2, '400x400')))


def changed(**kw):
    p = copy.deepcopy(PRODUCT)
    p.update(kw)
    return p


def set_zoho(ms, blocks):
    return "setTimeout(function(){document.getElementById('schemagenerator').innerText=%s},%d);" % (json.dumps(json.dumps(blocks)), ms)


# name: (path, zs_product, Zoho's block at the start, page body, script run on the page)
CASES = {
    'missing': (LANTERN, PRODUCT, ZOHO, PRICE, ''),
    'present': (LANTERN, PRODUCT, ZOHO_FULL, PRICE, ''),
    'returns_as_list': (LANTERN, PRODUCT, ZOHO, PRICE, set_zoho(900, ZOHO + [{'@type': ['Product'], 'name': 'Zoho'}])),
    'returns': (LANTERN, PRODUCT, ZOHO, PRICE, set_zoho(900, ZOHO_FULL)),
    'returns_then_goes': (LANTERN, PRODUCT, ZOHO, PRICE, set_zoho(500, ZOHO_FULL) + set_zoho(1000, ZOHO)),
    'no_zs_product': (LANTERN, None, ZOHO, PRICE + IMGS, ''),
    'other_product': (LANTERN, changed(product_id='999'), ZOHO, PRICE, ''),
    'two_variants': (LANTERN, changed(variants=PRODUCT['variants'] * 2), ZOHO, PRICE, ''),
    'damaged': (LANTERN, changed(images=[None, 'x', {'url': 5}], variants=[{'sku': 7, 'options': [None, {'name': 1}]}],
                                 specification_group=[None, {'attributes': 'x'}, {'attributes': [None, {'name': 3, 'value': 4}]}]), ZOHO, PRICE, ''),
    'throws': (LANTERN, PRODUCT, ZOHO, PRICE, "Object.defineProperty(zs_product,'images',{get:function(){throw new Error('x')}});"),
    'odd_values': (LANTERN, changed(images=[image(1, is_placeholder_image=True), {'url': '/zs-common/no-preview.jpg'}],
                                    variants=[{'sku': 'has space', 'options': [{'name': 'Width (mm)', 'value': 'wide'}]}]), ZOHO, PRICE, ''),
    'price_late': (LANTERN, PRODUCT, ZOHO, '<div id="late"></div>',
                   "setTimeout(function(){document.getElementById('late').innerHTML='%s'},700);" % PRICE.replace("'", '')),
    'no_price': (LANTERN, PRODUCT, ZOHO, '', ''),
    'not_a_lantern': ('/products/lantern-vent-rain-sensor/' + PID, PRODUCT, ZOHO, PRICE, ''),
}


def page(name):
    path, product, zoho, body, script = CASES[name]
    src = ''.join(open(os.path.join(ROOT, 'src', f), encoding='utf8').read() for f in ('00-core.js', '42-product-schema.js'))
    return ('<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="description" content="About it">'
            '<script type="application/ld+json" id="schemagenerator">%s</script>'
            '<script>window.onerror=function(m){document.documentElement.setAttribute("data-error",m)};%s</script>'
            '<script>%s</script></head><body><h1> A  lantern </h1><div data-zs-product-id="%s"></div>%s<script>%s</script></body></html>'
            % (json.dumps(zoho), 'window.zs_product=%s;' % json.dumps(product) if product else '', src, PID, body, script))


class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        name = self.path.split('?case=')[-1]
        data = page(name).encode() if name in CASES else b''
        self.send_response(200 if data else 404)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *a):
        pass


def load(port, name):
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as prof:
        out = subprocess.run([CHROME, '--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--user-data-dir=' + prof,
                              '--virtual-time-budget=9000', '--dump-dom', 'http://127.0.0.1:%d%s?case=%s' % (port, CASES[name][0], name)],
                             capture_output=True, text=True, timeout=60).stdout
    if 'A  lantern' not in out:
        raise RuntimeError('page did not load: ' + name)
    ours = re.findall(r'<script[^>]*id="tf-product-ld"[^>]*>(.*?)</script>', out, re.S)
    zoho = re.search(r'id="schemagenerator">(.*?)</script>', out, re.S).group(1)
    err = re.search(r'data-error="([^"]*)"', out)
    return {'ours': [json.loads(o) for o in ours], 'zoho_product': '"Product"' in zoho, 'error': err and html.unescape(err.group(1))}


def main():
    if not CHROME:
        sys.exit('Chrome not found')
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with ThreadPoolExecutor(4) as ex:
        r = dict(zip(CASES, ex.map(lambda n: load(srv.server_port, n), CASES)))
    fails = []

    def check(what, ok):
        print(('PASS  ' if ok else 'FAIL  ') + what)
        if not ok:
            fails.append(what)

    def one(name):
        return r[name]['ours'][0] if len(r[name]['ours']) == 1 else {}
    host = 'https://cdn1.zohoecommerce.com/product-images/P%s.jpg/900%s/1200x1200?storefront_domain=127.0.0.1'
    m = one('missing')
    check('no script errors on any page', not any(v['error'] for v in r.values()))
    check('Zoho missing: our block is added once', bool(m))
    check('photos: large, address ending kept, no repeats', m.get('image') == [host % (1, 1), host % (2, 2)])
    check('SKU and size', m.get('sku') == 'ABC-1000-2000' and m.get('size') == '1000mm x 2000mm')
    check('specifications: the four agreed, tidy names', [(a['name'], a['value']) for a in m.get('additionalProperty', [])] == [
        ('U-value (overall)', '1.0 W/m\u00b2K'), ('Glass thickness', '28mm'), ('Minimum upstand thickness', '70mm'), ('Recommended upstand height', '150mm')])
    check('basic details unchanged', m.get('name') == 'A lantern' and m.get('description') == 'About it' and m.get('productID') == PID
          and m.get('offers', {}).get('price') == '1601.58' and m['offers']['priceCurrency'] == 'GBP' and m['offers']['availability'] == 'https://schema.org/InStock')
    check('Zoho present: ours stays out', not r['present']['ours'] and r['present']['zoho_product'])
    check('Zoho comes back: ours is removed', not r['returns']['ours'] and r['returns']['zoho_product'])
    check('Zoho comes back written as a list: ours is removed', not r['returns_as_list']['ours'])
    check('Zoho goes again: ours returns', bool(one('returns_then_goes')) and not r['returns_then_goes']['zoho_product'])
    f = one('no_zs_product')
    check('no zs_product: page photos used, large, ending kept, no repeats', [i.split('/', 3)[3] for i in f.get('image', [])] == [
        'product-images/P1.jpg/9001/1200x1200?storefront_domain=x', 'product-images/P2.jpg/9002/1200x1200?storefront_domain=x'] and 'sku' not in f)
    o = one('other_product')
    check("another product's data is ignored", bool(o) and not {'sku', 'size', 'image', 'additionalProperty'} & set(o))
    t = one('two_variants')
    check('two variants: no SKU or size, rest kept', bool(t) and 'sku' not in t and 'size' not in t and 'image' in t)
    check('damaged Zoho data: basic block still added', one('damaged').get('name') == 'A lantern')
    check('reading Zoho data fails outright: basic block still added', one('throws').get('name') == 'A lantern')
    d = one('odd_values')
    check('placeholder photo, bad SKU and bad size left out', bool(d) and not {'sku', 'size', 'image'} & set(d))
    check('price arrives late: block still added', bool(one('price_late')))
    check('no price: no block', not r['no_price']['ours'])
    check('not a lantern page: no block', not r['not_a_lantern']['ours'])
    print('%d failed' % len(fails) if fails else 'All passed')
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
