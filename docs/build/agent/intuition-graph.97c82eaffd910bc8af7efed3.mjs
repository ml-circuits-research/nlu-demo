// node_modules/fflate/esm/browser.js
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]);
var fdeb = new u8([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]);
var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var freb = function(eb, start) {
  var b = new u16(31);
  for (var i2 = 0; i2 < 31; ++i2) {
    b[i2] = start += 1 << eb[i2 - 1];
  }
  var r = new i32(b[30]);
  for (var i2 = 1; i2 < 30; ++i2) {
    for (var j = b[i2]; j < b[i2 + 1]; ++j) {
      r[j] = j - b[i2] << 5 | i2;
    }
  }
  return { b, r };
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (i = 0; i < 32768; ++i) {
  x = (i & 43690) >> 1 | (i & 21845) << 1;
  x = (x & 52428) >> 2 | (x & 13107) << 2;
  x = (x & 61680) >> 4 | (x & 3855) << 4;
  rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var x;
var i;
var hMap = (function(cd, mb, r) {
  var s = cd.length;
  var i2 = 0;
  var l = new u16(mb);
  for (; i2 < s; ++i2) {
    if (cd[i2])
      ++l[cd[i2] - 1];
  }
  var le = new u16(mb);
  for (i2 = 1; i2 < mb; ++i2) {
    le[i2] = le[i2 - 1] + l[i2 - 1] << 1;
  }
  var co;
  if (r) {
    co = new u16(1 << mb);
    var rvb = 15 - mb;
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        var sv = i2 << 4 | cd[i2];
        var r_1 = mb - cd[i2];
        var v = le[cd[i2] - 1]++ << r_1;
        for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
          co[rev[v] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u16(s);
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        co[i2] = rev[le[cd[i2] - 1]++] >> 15 - cd[i2];
      }
    }
  }
  return co;
});
var flt = new u8(288);
for (i = 0; i < 144; ++i)
  flt[i] = 8;
var i;
for (i = 144; i < 256; ++i)
  flt[i] = 9;
var i;
for (i = 256; i < 280; ++i)
  flt[i] = 7;
var i;
for (i = 280; i < 288; ++i)
  flt[i] = 8;
var i;
var fdt = new u8(32);
for (i = 0; i < 32; ++i)
  fdt[i] = 5;
var i;
var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
var max = function(a) {
  var m = a[0];
  for (var i2 = 1; i2 < a.length; ++i2) {
    if (a[i2] > m)
      m = a[i2];
  }
  return m;
};
var bits = function(d, p, m) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8) >> (p & 7) & m;
};
var bits16 = function(d, p) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p & 7);
};
var shft = function(p) {
  return (p + 7) / 8 | 0;
};
var slc = function(v, s, e) {
  if (s == null || s < 0)
    s = 0;
  if (e == null || e > v.length)
    e = v.length;
  return new u8(v.subarray(s, e));
};
var ec = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  // determined by compression function
  "no callback",
  "invalid UTF-8 data",
  "invalid extra field",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data",
  // determined by unknown compression method
  "comment too long"
];
var err = function(ind, msg, nt) {
  var e = new Error(msg || ec[ind]);
  e.code = ind;
  if (Error.captureStackTrace)
    Error.captureStackTrace(e, err);
  if (!nt)
    throw e;
  return e;
};
var inflt = function(dat, st, buf, dict) {
  var sl = dat.length, dl = dict ? dict.length : 0, tbts = sl * 8;
  var noBuf = !buf, fst = st.i;
  var resize = noBuf || fst != 2;
  var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
  if (!sl || final && !lm)
    return noBuf ? new u8(0) : buf.subarray(0, st.b || 0);
  if (noBuf)
    buf = new u8(sl * 3);
  var cbuf = function(l2) {
    var bl = buf.length;
    if (l2 > bl) {
      var nbuf = new u8(Math.max(bl * 2, l2));
      nbuf.set(buf);
      buf = nbuf;
    }
  };
  do {
    if (!lm) {
      final = bits(dat, pos, 1);
      var type = bits(dat, pos + 1, 3);
      pos += 3;
      if (!type) {
        var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
        if (t > sl) {
          if (fst)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + l);
        buf.set(dat.subarray(s, Math.min(t, s + buf.length - bt)), bt);
        st.b = bt += l, st.p = pos = t * 8, st.f = final;
        continue;
      } else if (type == 1)
        lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
      else if (type == 2) {
        var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
        var tl = hLit + bits(dat, pos + 5, 31) + 1;
        pos += 14;
        var ldt = new u8(tl);
        var clt = new u8(19);
        for (var i2 = 0; i2 < hcLen; ++i2) {
          clt[clim[i2]] = bits(dat, pos + i2 * 3, 7);
        }
        pos += hcLen * 3;
        var clb = max(clt), clbmsk = (1 << clb) - 1;
        var clm = hMap(clt, clb, 1);
        for (var i2 = 0; i2 < tl; ) {
          var r = clm[bits(dat, pos, clbmsk)];
          pos += r & 15;
          var s = r >> 4;
          if (s < 16) {
            ldt[i2++] = s;
          } else {
            var c = 0, n = 0;
            if (s == 16)
              n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i2 - 1];
            else if (s == 17)
              n = 3 + bits(dat, pos, 7), pos += 3;
            else if (s == 18)
              n = 11 + bits(dat, pos, 127), pos += 7;
            while (n--)
              ldt[i2++] = c;
          }
        }
        var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
        lbt = max(lt);
        dbt = max(dt);
        lm = hMap(lt, lbt, 1);
        dm = hMap(dt, dbt, 1);
      } else
        err(1);
      if (pos > tbts) {
        if (fst)
          err(0);
        break;
      }
    }
    if (resize)
      cbuf(bt + 131072);
    var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
    var lpos = pos;
    for (; ; lpos = pos) {
      var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
      pos += c & 15;
      if (pos > tbts) {
        if (fst)
          err(0);
        break;
      }
      if (!c)
        err(2);
      if (sym < 256)
        buf[bt++] = sym;
      else if (sym == 256) {
        lpos = pos, lm = null;
        break;
      } else {
        var add2 = sym - 254;
        if (sym > 264) {
          var i2 = sym - 257, b = fleb[i2];
          add2 = bits(dat, pos, (1 << b) - 1) + fl[i2];
          pos += b;
        }
        var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
        if (!d)
          err(3);
        pos += d & 15;
        var dt = fd[dsym];
        if (dsym > 3) {
          var b = fdeb[dsym];
          dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
        }
        if (pos > tbts) {
          if (fst)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + 131072);
        var end = bt + add2;
        if (bt < dt) {
          var shift = dl - dt, dend = Math.min(dt, end);
          if (shift + bt < 0)
            err(3);
          for (; bt < dend; ++bt)
            buf[bt] = dict[shift + bt];
        }
        for (; bt < end; ++bt)
          buf[bt] = buf[bt - dt];
      }
    }
    st.l = lm, st.p = lpos, st.b = bt, st.f = final;
    if (lm)
      final = 1, st.m = lbt, st.d = dm, st.n = dbt;
  } while (!final && (resize || bt < buf.length));
  return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
};
var et = /* @__PURE__ */ new u8(0);
var b2 = function(d, b) {
  return d[b] | d[b + 1] << 8;
};
var b4 = function(d, b) {
  return (d[b] | d[b + 1] << 8 | d[b + 2] << 16 | d[b + 3] << 24) >>> 0;
};
var b8 = function(d, b) {
  return b4(d, b) + b4(d, b + 4) * 4294967296;
};
function inflateSync(data2, opts) {
  return inflt(data2, { i: 2 }, opts && opts.out, opts && opts.dictionary);
}
var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
var tds = 0;
try {
  td.decode(et, { stream: true });
  tds = 1;
} catch (e) {
}
var dutf8 = function(d) {
  for (var r = "", i2 = 0; ; ) {
    var c = d[i2++];
    var eb = (c > 127) + (c > 223) + (c > 239);
    if (i2 + eb > d.length)
      return { s: r, r: slc(d, i2 - 1) };
    if (!eb)
      r += String.fromCharCode(c);
    else if (eb == 3) {
      c = ((c & 15) << 18 | (d[i2++] & 63) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63) - 65536, r += String.fromCharCode(55296 | c >> 10, 56320 | c & 1023);
    } else if (eb & 1)
      r += String.fromCharCode((c & 31) << 6 | d[i2++] & 63);
    else
      r += String.fromCharCode((c & 15) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63);
  }
};
function strFromU8(dat, latin1) {
  if (latin1) {
    var r = "";
    for (var i2 = 0; i2 < dat.length; i2 += 16384)
      r += String.fromCharCode.apply(null, dat.subarray(i2, i2 + 16384));
    return r;
  } else if (td) {
    return td.decode(dat);
  } else {
    var _a2 = dutf8(dat), s = _a2.s, r = _a2.r;
    if (r.length)
      err(8);
    return s;
  }
}
var slzh = function(d, b) {
  return b + 30 + b2(d, b + 26) + b2(d, b + 28);
};
var dzs = function(d, u, c) {
  return u ? strFromU8(d) : c ? c(d) : strFromU8(d, true);
};
var rzd = function(e) {
  return new Date((e >> 25) + 1980, (e >> 21 & 15) - 1, e >> 16 & 31, e >> 11 & 31, e >> 5 & 63, (e & 31) << 1);
};
var zh = function(d, b, c) {
  var fnl = b2(d, b + 28), efl = b2(d, b + 30), fn = dzs(d.subarray(b + 46, b + 46 + fnl), b2(d, b + 8) & 2048, c), es = b + 46 + fnl;
  var _a2 = z64hs(d, es, efl, b4(d, b + 20), b4(d, b + 24), b4(d, b + 42)), sc = _a2[0], su = _a2[1], off = _a2[2];
  return [b2(d, b + 10), rzd(b4(d, b + 12)), sc, su, fn, es + efl + b2(d, b + 32), b4(d, b + 38), off];
};
var z64hs = function(d, b, l, sc, su, off) {
  var nsc = sc == 4294967295, nsu = su == 4294967295, noff = off == 4294967295, e = b + l;
  var nf = nsc + nsu + noff;
  if (nf) {
    for (; b + 4 < e; b += 4 + b2(d, b + 2)) {
      if (b2(d, b) == 1) {
        return [
          nsc ? b8(d, b + 4 + 8 * nsu) : sc,
          nsu ? b8(d, b + 4) : su,
          noff ? b8(d, b + 4 + 8 * (nsu + nsc)) : off,
          1
        ];
      }
    }
  }
  return [sc, su, off, 0];
};
function unzipSync(data2, opts) {
  var files = /* @__PURE__ */ Object.create(null);
  var l = data2.length;
  var e = l - 22;
  for (; b4(data2, e) != 101010256; --e) {
    if (e < 0 || l - e > 65558)
      err(13);
  }
  ;
  var c = b2(data2, e + 8);
  var o = b4(data2, e + 16);
  if (b4(data2, e - 20) == 117853008) {
    var ze = b8(data2, e - 12);
    if (b4(data2, ze) == 101075792) {
      c = b4(data2, ze + 32);
      o = b8(data2, ze + 48);
    }
  }
  if (!c)
    return files;
  var fltr = opts && opts.filter;
  var fnd = opts && opts.filenameDecoder;
  for (var i2 = 0; i2 < c; ++i2) {
    var _a2 = zh(data2, o, fnd), c_1 = _a2[0], mtm = _a2[1], sc = _a2[2], su = _a2[3], fn = _a2[4], no = _a2[5], ea = _a2[6], off = _a2[7], b = slzh(data2, off);
    o = no;
    if (o > l || b + sc > l || c_1 == 8 && su > sc * 1032)
      err(13);
    if (!fltr || fltr({
      name: fn,
      compression: c_1,
      mtime: mtm,
      attrs: ea,
      size: sc,
      originalSize: su
    })) {
      if (!c_1)
        files[fn] = slc(data2, b, b + sc);
      else if (c_1 == 8)
        files[fn] = inflateSync(data2.subarray(b, b + sc), { out: new u8(su) });
      else
        err(14, "unknown compression type " + c_1);
    }
  }
  return files;
}

// lib/semantic-goal.mjs
var SEMANTIC_GOAL_UPSTREAM = Object.freeze({
  repository: "https://github.com/ml-circuits-research/soplang-nlu",
  commit: "ba24630b086b0c01219e64bffd33fdb5cda028ac",
  schemaPath: "schemas/semantic-goal/schema.sop",
  schemaSha256: "10b5be713319befcaac32b3bd86a1fab37f1d74ecbd5a6d5e20dc46189d17670",
  checkerPath: "lib/semantic-goal.mjs"
});
var typeNames = "info query task constraint expressive attachment profile preference desire intention opinion suggestion commitment declaration answer correction agreement disagreement acknowledgement topic".split(" ");
var schemaRows = String.raw`
concept kind=string head=true
name kind=string many=true
property kind=string kind=ref type=semantic-goal.wire many=true
most kind=string many=true
more kind=string many=true
less kind=string many=true
least kind=string many=true
quantity kind=integer kind=atom
year kind=integer
month kind=integer
day kind=integer
measure kind=integer kind=decimal
minimum kind=integer kind=decimal
maximum kind=integer kind=decimal
animacy enum=human enum=nonhuman
gender enum=female enum=male
unit kind=string kind=ref type=semantic-goal.wire
rate kind=string kind=integer kind=ref type=semantic-goal.wire many=true
either kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
relation enum=before enum=after enum=until enum=since enum=during enum=within enum=between enum=around enum=near enum=inside enum=outside enum=above enum=below enum=behind enum=across enum=along enum=against enum=beyond enum=toward enum=through
text kind=string
tense enum=past enum=present enum=future
aspect enum=progressive enum=perfect many=true
modality enum=possibility enum=necessity
polarity enum=negative enum=asked
identity enum=asked
focus enum=addition enum=only enum=even enum=particular
certainty enum=uncertain enum=sure
emphasis enum=strong
attitude enum=positive enum=negative enum=hope
degree enum=high enum=low enum=excess enum=enough
speaker kind=atom kind=ref type=semantic-goal.wire
mood enum=hypothetical
agent kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true argument=subject argument=holder
theme kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true argument=object argument=holder
recipient kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
possessor kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
whole kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
location kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
time kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
source kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
destination kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
beneficiary kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
instrument kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
manner kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
cause kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
concession kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
result kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
purpose kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
condition kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
topic kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true argument=object
duration kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
frequency kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
accompanier kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
standard kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
exception kind=string kind=integer kind=atom kind=ref type=semantic-goal.wire many=true
given kind=ref type=semantic-goal.info type=semantic-goal.constraint type=semantic-goal.attachment type=semantic-goal.profile type=semantic-goal.preference type=semantic-goal.desire type=semantic-goal.intention type=semantic-goal.opinion type=semantic-goal.commitment type=semantic-goal.declaration type=semantic-goal.answer type=semantic-goal.correction type=semantic-goal.agreement type=semantic-goal.disagreement many=true
depends kind=ref type=semantic-goal.query type=semantic-goal.task many=true
inferred kind=atom many=true
`;
var semanticGoalSchema = (() => {
  const slots = /* @__PURE__ */ Object.create(null), order = [];
  for (const row of schemaRows.trim().split("\n")) {
    const key = row.split(" ", 1)[0];
    const all = (name) => [...row.matchAll(new RegExp(`\\s${name}=(\\S+)`, "gu"))].map((match) => match[1]);
    order.push(key);
    slots[key] = Object.freeze({
      kinds: Object.freeze(all("kind")),
      options: Object.freeze(all("enum")),
      targets: Object.freeze(all("type")),
      many: all("many")[0] === "true"
    });
  }
  return Object.freeze({
    types: Object.freeze(typeNames.map((name) => "semantic-goal." + name)),
    slots: Object.freeze(slots),
    order: Object.freeze(order)
  });
})();
var LINKING_KEYS = new Set("about above across after against along although among around as at because before behind below beneath beside between beyond by despite down during except for from if in inside into like near of off on onto out outside over past per since so than though through throughout till to toward towards under unless until up upon via when whether while with within without".split(" "));

// lib/types.mjs
var shape = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var typeSchemas = {
  "type.spec": shape({ name: "string", kind: "string", base: "string?", item: "string?", closed: "boolean?", minimum: "number?", maximum: "number?", description: "string?" }),
  "type.enum": shape({ of: "ref", value: "term" }),
  "type.field": shape({ of: "ref", name: "string", datatype: "string", required: "boolean", description: "string?" }),
  "type.option": shape({ of: "ref", datatype: "string" })
};
var BUILTIN_TYPES = new Map(["string", "text", "path", "number", "integer", "boolean", "null"].map((name) => [name, Object.freeze({ name, kind: "primitive" })]));

// knowledge/knowledge.mjs
var shape2 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var knowledgeSchemas = {
  "rule.spec": shape2({ name: "string", description: "string?" }),
  "rule.when": shape2({ rule: "ref", order: "number", pattern: "ref" }),
  "rule.then": shape2({ rule: "ref", pattern: "ref" }),
  "rule.guard": shape2({ rule: "ref", order: "number", operator: "string", left: "term", right: "term" })
};

// lib/policy.mjs
var shape3 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var policySchemas = {
  "policy.scope": shape3({ purpose: "string", kind: "string", allowed: "boolean", description: "string?" }),
  "policy.forbid": shape3({ tool: "ref", when: "ref?", purpose: "string?", description: "string?" }),
  "policy.penalty": shape3({ tool: "ref", amount: "number", when: "ref?", purpose: "string?", description: "string?" })
};

// lib/transitions.mjs
var shape4 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var transitionSchemas = {
  "tool.transition": shape4({ tool: "ref", outcome: "string", complete: "boolean", description: "string?" }),
  "tool.effect": shape4({ transition: "ref", action: "string", pattern: "ref" })
};

// lib/intuition/plans.mjs
var fields = Object.fromEntries([["feature", "string"], ["weight", "number"]].map(([key, type]) => [key, { type, required: true }]));

// lib/priority-queue.mjs
var PriorityQueue = class {
  #items = [];
  constructor(compare) {
    this.compare = compare;
  }
  get size() {
    return this.#items.length;
  }
  peek() {
    return this.#items[0];
  }
  push(value) {
    const items = this.#items;
    let i2 = items.length;
    items.push(value);
    while (i2 > 0) {
      const p = i2 - 1 >>> 1;
      if (this.compare(items[p], value) <= 0)
        break;
      items[i2] = items[p];
      i2 = p;
    }
    items[i2] = value;
  }
  pop() {
    const items = this.#items;
    if (!items.length)
      return void 0;
    const first = items[0], last = items.pop();
    if (!items.length)
      return first;
    let i2 = 0;
    while (i2 * 2 + 1 < items.length) {
      let c = i2 * 2 + 1;
      if (c + 1 < items.length && this.compare(items[c + 1], items[c]) < 0)
        c++;
      if (this.compare(last, items[c]) <= 0)
        break;
      items[i2] = items[c];
      i2 = c;
    }
    items[i2] = last;
    return first;
  }
};

// lib/investigation.mjs
var shape5 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/u, ""), required: !type.endsWith("?") }])) });
var investigationSchemas = {
  "investigation.spec": shape5({ obligation: "ref", discovery: "ref", role: "string", mode: "string?" })
};

// lib/search.mjs
var shape6 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var searchSchemas = { "tool.search": shape6({ tool: "ref", pattern: "ref", source: "string", cursor: "string?", pageSize: "string?", description: "string?" }) };

// lib/contracts.mjs
var shape7 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var patternSlots = Object.fromEntries(semanticGoalSchema.order.filter((key) => !["text", "given", "depends"].includes(key)).map((key) => [key, { type: "term", required: key === "concept" }]));
var catalogSchemas = {
  ...typeSchemas,
  ...knowledgeSchemas,
  ...policySchemas,
  ...transitionSchemas,
  ...searchSchemas,
  ...investigationSchemas,
  "tool.spec": shape7({ name: "string", handler: "string", kind: "string", cost: "number", retries: "number", idempotent: "boolean", executable: "string?", description: "string?" }),
  "tool.param": shape7({ tool: "ref", name: "string", variable: "term", datatype: "string", required: "boolean", default: "term?", description: "string?" }),
  "tool.output": shape7({ tool: "ref", name: "string", variable: "term", datatype: "string", scope: "string?", description: "string?" }),
  "tool.local": shape7({ tool: "ref", variable: "term", datatype: "string", description: "string?" }),
  "tool.need": shape7({ tool: "ref", order: "number", pattern: "ref" }),
  "tool.provide": shape7({ tool: "ref", pattern: "ref" }),
  "tool.outcome": shape7({ tool: "ref", name: "string", action: "string", applied: "string", description: "string?" }),
  "tool.observe": shape7({ outcome: "ref", pattern: "ref", required: "boolean" }),
  "tool.invalidate": shape7({ outcome: "ref", pattern: "ref" }),
  "tool.reconcile": shape7({ tool: "ref", using: "ref", port: "string", receipt: "ref?" }),
  "tool.argv": shape7({ tool: "ref", order: "number", value: "term" }),
  "sg.pattern": { open: false, fields: patternSlots },
  "kb.pattern": { open: true, fields: { concept: { type: "term", required: true }, polarity: { type: "term", required: false } } },
  "query.role": shape7({ concept: "string", semantic: "string", field: "string" }),
  "goal.intent": shape7({ concept: "string", description: "string?" }),
  "goal.want": shape7({ intent: "ref", order: "number", pattern: "ref" }),
  "query.binding": shape7({ concept: "string", role: "string" }),
  "fact.spec": shape7({ concept: "string", mode: "string", description: "string?" }),
  "fact.key": shape7({ fact: "ref", role: "string", order: "number" }),
  "fact.slot": shape7({ fact: "ref", role: "string", datatype: "string", required: "boolean", description: "string?" })
};

// lib/native-facts.mjs
var shape8 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([key, type]) => [key, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var nativeSchemas = {
  "kb.fact": { open: true, fields: { concept: { type: "string", required: true }, polarity: { type: "string", required: false } } },
  "kb.observation": shape8({ operation: "string", tool: "string", outcome: "string" }),
  "kb.evidence": shape8({ fact: "ref", observedAt: "number", source: "string" }),
  "kb.page": shape8({ source: "string", snapshot: "string", scope: "ref", cursor: "string", nextCursor: "string?", complete: "boolean", count: "number", observedAt: "number?" })
};

// knowledge/knowledge-package.mjs
var shape9 = (fields2) => ({ open: false, fields: Object.fromEntries(Object.entries(fields2).map(([name, type]) => [name, { type: type.replace(/\?$/, ""), required: !type.endsWith("?") }])) });
var packageSchemas = {
  "knowledge.package": shape9({ name: "string", version: "string", catalog: "string", policy: "string", description: "string?" }),
  "knowledge.source": shape9({ name: "string", uri: "string", license: "string" }),
  "knowledge.dataset": shape9({ source: "ref", path: "string", format: "string", mapping: "ref?", observedAt: "number?", delimiter: "string?" }),
  "knowledge.mapping": shape9({ concept: "string" }),
  "knowledge.field": shape9({ mapping: "ref", column: "string", role: "string", datatype: "string", trim: "boolean?" }),
  "knowledge.constant": shape9({ mapping: "ref", role: "string", value: "term" }),
  "knowledge.value": shape9({ mapping: "ref", role: "string", from: "string", to: "term" }),
  "knowledge.check": shape9({ name: "string", pattern: "ref", min: "number", max: "number?" }),
  "kb.pattern": { open: true, fields: { concept: { type: "string", required: true }, polarity: { type: "term", required: false } } }
};
var knowledgeReportSchemas = {
  "knowledge.report": shape9({ command: "string", status: "string", name: "string?", version: "string?", facts: "number?", datasets: "number?", warnings: "number?", snapshot: "string?", previousSnapshot: "string?", generation: "number?", imported: "number?", policy: "string?", digest: "string?", error: "string?", detail: "string?" }),
  "knowledge.count": shape9({ report: "ref", kind: "string", count: "number" }),
  "knowledge.decision": shape9({ report: "ref", index: "number", identity: "string", kind: "string", reason: "string" }),
  "knowledge.notice": shape9({ report: "ref", code: "string", message: "string" }),
  "knowledge.check-result": shape9({ report: "ref", name: "string", status: "string", min: "number", max: "number?", count: "number", complete: "boolean", examined: "number", pages: "number", snapshot: "string?", detail: "string?" })
};
var defaultKnowledgeLimits = Object.freeze({ maxFacts: 1e4, maxBytes: 16 * 1024 * 1024, maxDatasets: 100, maxChecks: 100, maxColumns: 1e3 });
var fail = (message) => {
  throw new TypeError(message);
};
var text = (value, label) => {
  if (typeof value !== "string" || !value.trim()) fail(label + " must be a nonempty string");
  return value;
};
function packageRelativePath(value) {
  text(value, "Package path");
  if (value.includes("\\") || value.includes("\0") || value.startsWith("/") || /^[A-Za-z]:/.test(value) || value.split("/").some((part) => !part || part === "." || part === "..")) fail("Package paths must be confined relative paths: " + value);
  return value;
}

// knowledge/zip-files.mjs
async function readZipFiles(input, { maxBytes, maxFiles }) {
  if (typeof Blob !== "undefined" && input instanceof Blob) {
    if (input.size > maxBytes) throw new TypeError("ZIP byte budget exceeded");
    input = await input.arrayBuffer();
  }
  const bytes = input instanceof ArrayBuffer ? new Uint8Array(input) : input;
  if (!(bytes instanceof Uint8Array)) throw new TypeError("Expected ZIP bytes or a Blob");
  if (bytes.byteLength > maxBytes) throw new TypeError("ZIP byte budget exceeded");
  const lengths = /* @__PURE__ */ new Map();
  let expanded = 0;
  const files = unzipSync(bytes, { filter(entry) {
    const directory = entry.name.endsWith("/");
    const path = packageRelativePath(directory ? entry.name.slice(0, -1) : entry.name);
    if (lengths.has(path)) throw new TypeError("Duplicate ZIP entry " + path);
    lengths.set(path, entry.originalSize);
    if (lengths.size > maxFiles) throw new TypeError("ZIP entry budget exceeded");
    if (directory && entry.originalSize !== 0 || entry.compression === 0 && entry.size !== entry.originalSize)
      throw new TypeError("Invalid ZIP entry length for " + path);
    expanded += entry.originalSize;
    if (expanded > maxBytes) throw new TypeError("ZIP expansion budget exceeded");
    return !directory;
  } });
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  return new Map(Object.entries(files).map(([name, data2]) => {
    if (data2.length !== lengths.get(name)) throw new TypeError("Invalid ZIP entry length for " + name);
    return [name, decoder.decode(data2)];
  }));
}

// lib/intuition/corridor-features.mjs
var CORRIDOR_FEATURE_NAMES = Object.freeze([
  "within_cost_bound",
  "minimum_cost_slack",
  "minimum_hop_witness",
  "premises_reachable",
  "fraction_reachable",
  "proof_layer_proximity"
]);
function shortestPaths(start, edges) {
  const distance = /* @__PURE__ */ new Map();
  const queue = new PriorityQueue((left, right) => left.cost - right.cost || left.hops - right.hops);
  queue.push({ node: start, cost: 0, hops: 0 });
  while (queue.size) {
    const current = queue.pop();
    if (distance.has(current.node)) continue;
    distance.set(current.node, current);
    for (const { node, weight } of edges.get(current.node) ?? []) {
      if (!distance.has(node)) queue.push({ node, cost: current.cost + weight, hops: current.hops + 1 });
    }
  }
  return distance;
}
function weightedContext(goal, candidates) {
  if (typeof goal.start !== "string" || typeof goal.target !== "string") return null;
  const expected = { route: "edge", bound: "bound" }[goal.concept];
  if (!expected) return null;
  const forward = /* @__PURE__ */ new Map(), reverse = /* @__PURE__ */ new Map();
  function add2(index, key, node, weight) {
    const adjacent = index.get(key) ?? [];
    adjacent.push({ node, weight });
    index.set(key, adjacent);
  }
  for (const { concept, roles } of candidates) {
    if (concept !== expected || roles.polarity === "negative") continue;
    const { from, to, cost, offset } = roles;
    const weight = cost ?? offset;
    if (typeof from !== "string" || typeof to !== "string" || !Number.isFinite(weight) || weight < 0) continue;
    add2(forward, from, to, weight);
    add2(reverse, to, from, weight);
  }
  const fromStart = shortestPaths(goal.start, forward);
  const minimum = fromStart.get(goal.target);
  return minimum ? { fromStart, toTarget: shortestPaths(goal.target, reverse), minimum, expected } : null;
}
function ruleDepths(goal, candidates) {
  if (goal.concept !== "prove") return null;
  const depth = /* @__PURE__ */ new Map();
  const rules = [];
  for (const { concept, roles } of candidates) {
    if (roles.polarity === "negative") continue;
    if (concept === "assertion" && typeof roles.atom === "string") depth.set(roles.atom, 0);
    if (concept === "rule" && typeof roles.head === "string" && Array.isArray(roles.body) && roles.body.length <= 128)
      rules.push(roles);
  }
  for (let layer = 1; layer <= 12; layer++) {
    const frontier = /* @__PURE__ */ new Set();
    for (const { head, body } of rules)
      if (!depth.has(head) && body.every((atom) => depth.has(atom))) frontier.add(head);
    if (!frontier.size) break;
    for (const atom of frontier) depth.set(atom, layer);
  }
  return depth;
}
function prepareCorridorFeatures(goal, candidates) {
  const weighted = weightedContext(goal, candidates);
  const depth = ruleDepths(goal, candidates);
  return ({ concept, roles }, core) => {
    const features = new Float64Array(CORRIDOR_FEATURE_NAMES.length);
    if (roles.polarity === "negative") return features;
    if (weighted && concept === weighted.expected) {
      const from = weighted.fromStart.get(roles.from), to = weighted.toTarget.get(roles.to);
      const weight = roles.cost ?? roles.offset;
      if (from && to && Number.isFinite(weight) && weight >= 0) {
        const total = from.cost + weight + to.cost;
        const slack = Math.max(0, total - weighted.minimum.cost);
        features[0] = total <= (goal.maxCost ?? weighted.minimum.cost) ? 1 : 0;
        features[1] = 1 / (1 + slack);
        features[2] = slack === 0 && from.hops + 1 + to.hops === weighted.minimum.hops ? 1 : 0;
      }
    }
    if (depth && concept === "rule" && Array.isArray(roles.body)) {
      const known = roles.body.filter((atom) => depth.has(atom));
      features[3] = Number(known.length === roles.body.length);
      features[4] = known.length / Math.max(1, roles.body.length);
      features[5] = depth.has(roles.head) ? core[11] / (1 + depth.get(roles.head)) : 0;
    }
    return features;
  };
}

// lib/intuition/features.mjs
var CORRIDOR_FEATURE_VERSION = "sop-relevance-features-v2";
var FEATURE_VERSION = "sop-relevance-features-v1";
var FEATURE_NAMES = Object.freeze(["lexical_overlap", "entity_overlap", "concept_match", "head_is_target", "from_is_start", "body_has_start", "body_known_fraction", "atom_known", "forward_head", "forward_body_max", "forward_body_min", "backward_head", "backward_body_max", "body_count", "cost_inverse", "is_assertion", "is_rule", "is_edge", "is_bound", "in_degree", "out_degree", "negative_polarity", "positive_polarity", "role_name_overlap", "target_token_overlap", "start_token_overlap", "pool_fraction", "bias_feature", "forward_backward_product", "body_known_backward_product", "direct_request_match", "has_source"]);
var scalar = (value) => typeof value === "string" || typeof value === "number" || typeof value === "boolean";
var words = (value) => String(value ?? "").toLowerCase().split(/[^\p{L}\p{N}_-]+/u).filter(Boolean);
var list = (value) => value === void 0 ? [] : Array.isArray(value) ? value : [value];
var plain = (x2) => x2 && typeof x2 === "object" && !Array.isArray(x2) && (Object.getPrototypeOf(x2) === Object.prototype || Object.getPrototypeOf(x2) === null);
function assertRankingInput(goal, candidates, { maxCandidates = 1e4 } = {}) {
  if (!plain(goal) || !Array.isArray(candidates) || candidates.length > maxCandidates) throw TypeError("Expected a goal record and a bounded candidate array");
  const seen = /* @__PURE__ */ new Set();
  for (const c of candidates) {
    if (!plain(c) || typeof c.id !== "string" || !c.id || seen.has(c.id) || typeof c.concept !== "string" || !plain(c.roles ?? {})) throw TypeError("Candidates require unique IDs, concepts, and role records");
    seen.add(c.id);
  }
}
function terms(value, out = [], depth = 0) {
  if (depth > 8 || out.length > 1024) return out;
  if (scalar(value)) out.push(String(value));
  else if (Array.isArray(value)) for (const item of value) terms(item, out, depth + 1);
  else if (plain(value)) for (const [key, item] of Object.entries(value)) {
    if (["id", "label", "relevance", "split", "family", "proof", "support", "solution"].includes(key)) continue;
    terms(item, out, depth + 1);
  }
  return out;
}
function endpoints(c) {
  const r = c.roles ?? {};
  if (c.concept === "assertion") return { head: String(r.atom ?? ""), body: [] };
  if (c.concept === "rule") return { head: String(r.head ?? ""), body: list(r.body).map(String) };
  return { head: String(r.to ?? r.target ?? ""), body: list(r.from ?? r.source).map(String) };
}
function boundedDistances(seeds, adj, maxDepth = 4) {
  const d = /* @__PURE__ */ new Map(), queue = [];
  for (const seed of seeds) if (seed && !d.has(seed)) {
    d.set(seed, 0);
    queue.push(seed);
  }
  for (let i2 = 0; i2 < queue.length; i2++) {
    const at = queue[i2], depth = d.get(at);
    if (depth >= maxDepth) continue;
    for (const next of adj.get(at) ?? []) if (!d.has(next)) {
      d.set(next, depth + 1);
      queue.push(next);
    }
  }
  return d;
}
var proximity = (dist, node) => dist.has(node) ? 1 / (1 + dist.get(node)) : 0;
function prepareFeatureContext(goal, candidates) {
  assertRankingInput(goal, candidates);
  const forward = /* @__PURE__ */ new Map(), backward = /* @__PURE__ */ new Map(), known = new Set(list(goal.known).map(String));
  if (goal.start !== void 0) known.add(String(goal.start));
  const add2 = (map, key, value) => {
    if (!map.has(key)) map.set(key, /* @__PURE__ */ new Set());
    map.get(key).add(value);
  };
  for (const candidate of candidates) {
    const { head, body } = endpoints(candidate);
    for (const from of body) if (from && head) {
      add2(forward, from, head);
      add2(backward, head, from);
    }
  }
  const target = String(goal.target ?? goal.roles?.target ?? ""), start = String(goal.start ?? ""), gterms = terms(goal), gtokens = new Set(gterms.flatMap(words)), entities = new Set([...list(goal.entities).map(String), target, start, ...known].filter(Boolean));
  return { goal, candidates, known, target, start, gtokens, entities, forward, backward, fd: boundedDistances([...known], forward), bd: boundedDistances([target], backward), gkeys: new Set(Object.keys(goal.roles ?? goal)) };
}
function withContext(goal, candidate, context) {
  const r = candidate.roles ?? {}, values = terms(r), tokens = /* @__PURE__ */ new Set([candidate.concept, ...values.flatMap(words)]), { head, body } = endpoints(candidate), knownFraction = body.length ? body.filter((x2) => context.known.has(x2)).length / body.length : 0;
  const fHead = proximity(context.fd, head), fBody = body.map((x2) => proximity(context.fd, x2)), bHead = proximity(context.bd, head), bBody = body.map((x2) => proximity(context.bd, x2));
  const overlap = [...tokens].filter((x2) => context.gtokens.has(x2)).length / Math.max(1, tokens.size), entity = values.filter((x2) => context.entities.has(x2)).length / Math.max(1, values.length), cost = Number(r.cost ?? r.offset ?? 1);
  const targetTokens = new Set(words(context.target)), startTokens = new Set(words(context.start)), roleKeys = Object.keys(r).filter((k) => !["id", "label", "relevance", "split", "family", "proof", "support", "solution"].includes(k));
  return Float64Array.from([
    overlap,
    entity,
    candidate.concept === goal.concept ? 1 : 0,
    head && head === context.target ? 1 : 0,
    body.length && body[0] === context.start ? 1 : 0,
    body.includes(context.start) ? 1 : 0,
    knownFraction,
    context.known.has(String(r.atom ?? "")) ? 1 : 0,
    fHead,
    fBody.length ? Math.max(...fBody) : 0,
    fBody.length ? Math.min(...fBody) : 0,
    bHead,
    bBody.length ? Math.max(...bBody) : 0,
    Math.min(body.length, 8) / 8,
    Number.isFinite(cost) && cost >= 0 ? 1 / (1 + cost) : 0,
    candidate.concept === "assertion" ? 1 : 0,
    candidate.concept === "rule" ? 1 : 0,
    candidate.concept === "edge" ? 1 : 0,
    candidate.concept === "bound" ? 1 : 0,
    Math.min(context.backward.get(head)?.size ?? 0, 16) / 16,
    Math.min(context.forward.get(head)?.size ?? 0, 16) / 16,
    r.polarity === "negative" ? 1 : 0,
    r.polarity === "positive" || r.polarity === void 0 ? 1 : 0,
    roleKeys.filter((k) => context.gkeys.has(k)).length / Math.max(1, roleKeys.length),
    [...tokens].filter((t) => targetTokens.has(t)).length / Math.max(1, targetTokens.size),
    [...tokens].filter((t) => startTokens.has(t)).length / Math.max(1, startTokens.size),
    Math.min(context.candidates.length, 256) / 256,
    1,
    fHead * bHead,
    knownFraction * bHead,
    candidate.concept === goal.requestedConcept ? 1 : 0,
    candidate.source ? 1 : 0
  ]);
}
function featureCount(version) {
  if (version === FEATURE_VERSION) return FEATURE_NAMES.length;
  if (version === CORRIDOR_FEATURE_VERSION) return FEATURE_NAMES.length + CORRIDOR_FEATURE_NAMES.length;
  return void 0;
}
function encodePool(goal, candidates, version = FEATURE_VERSION) {
  const context = prepareFeatureContext(goal, candidates);
  if (version === FEATURE_VERSION) return candidates.map((candidate) => withContext(goal, candidate, context));
  if (version !== CORRIDOR_FEATURE_VERSION) throw new TypeError("Unknown intuition feature version");
  const corridor = prepareCorridorFeatures(goal, candidates);
  return candidates.map((candidate) => {
    const core = withContext(goal, candidate, context);
    const features = new Float64Array(featureCount(version));
    features.set(core);
    features.set(corridor(candidate, core), core.length);
    return features;
  });
}

// skills/intuition-graph/features.mjs
var candidateWidth = featureCount(CORRIDOR_FEATURE_VERSION);
var entityWidth = 4;
function endpoints2(candidate) {
  const { concept, roles } = candidate;
  if (concept === "assertion") return { head: roles.atom, body: [] };
  if (concept === "rule" && Array.isArray(roles.body)) return { head: roles.head, body: roles.body };
  if (concept === "edge" || concept === "bound") return { head: roles.to, body: [roles.from] };
  throw new TypeError("Unsupported premise type");
}
function encodeGraph(goal, candidates, mode = "graph") {
  if (!goal || !["prove", "route", "bound"].includes(goal.concept) || typeof goal.target !== "string" || goal.target.length > 512 || goal.concept !== "prove" && typeof goal.start !== "string" || goal.known !== void 0 && (!Array.isArray(goal.known) || goal.known.length > 4096) || !Array.isArray(candidates) || candidates.length > 512 || !["graph", "local"].includes(mode))
    throw new TypeError("Expected a bounded finite Horn or weighted proof pool");
  const known = new Set(goal.known);
  const atoms = /* @__PURE__ */ new Map(), entities = [], body = [], head = [];
  let incidence = 0;
  const allocate = (name) => entities.push([
    Number(name === goal.start),
    Number(name === goal.target),
    Number(known.has(name)),
    1
  ]) - 1;
  function entity(name) {
    if (typeof name !== "string" || !name || name.length > 512)
      throw new TypeError("Invalid premise endpoint");
    if (mode === "local") return allocate(name);
    if (!atoms.has(name)) atoms.set(name, allocate(name));
    return atoms.get(name);
  }
  for (const candidate of candidates) {
    const terms2 = endpoints2(candidate);
    incidence += 1 + terms2.body.length;
    if (incidence > 4096 || terms2.body.length > 128) throw new TypeError("Premise incidence exceeds graph budget");
    head.push(entity(terms2.head));
    body.push(terms2.body.map(entity));
  }
  return {
    candidates: encodePool(goal, candidates, CORRIDOR_FEATURE_VERSION).map((vector) => Array.from(vector)),
    entities,
    body,
    head
  };
}

// skills/intuition-graph/model.mjs
var width = 48;
var rounds = 4;
function layerShapes() {
  return [
    ["candidate", candidateWidth, width],
    ["entity", entityWidth, width],
    ...Array.from({ length: rounds }, (_, index) => [
      ["premise" + index, 3 * width, width],
      ["symbol" + index, 3 * width, width]
    ]).flat(),
    ["score", width, 1]
  ];
}
var modelParameters = /* @__PURE__ */ new WeakMap();
function loadGraphModel(metadataText, weightBytes) {
  if (typeof metadataText !== "string" || metadataText.length > 8192 || !(weightBytes instanceof Uint8Array)) throw new TypeError("Invalid graph model files");
  const meta = JSON.parse(metadataText);
  const shapes = layerShapes();
  const count = shapes.reduce((sum, [, input, output]) => sum + output * (1 + input), 0);
  if (!meta || meta.format !== 1 || meta.width !== width || meta.rounds !== rounds || !["graph", "local"].includes(meta.mode) || typeof meta.id !== "string" || !/^intuition-graph-(?:graph|local)-\d+$/u.test(meta.id) || !Number.isInteger(meta.epoch) || meta.epoch < 0 || meta.epoch > 100 || !/^[a-f0-9]{64}$/u.test(meta.trainingDigest) || weightBytes.length !== 4 * count)
    throw new TypeError("Unsupported graph model architecture or weights");
  const layers = {};
  const view = new DataView(weightBytes.buffer, weightBytes.byteOffset, weightBytes.byteLength);
  let offset = 0;
  const read = () => {
    const value = view.getFloat32(offset, true);
    offset += 4;
    if (!Number.isFinite(value)) throw new TypeError("Nonfinite intuition weight");
    return value;
  };
  for (const [name, input, output] of shapes) {
    layers[name] = {
      input,
      output,
      weights: Float32Array.from({ length: input * output }, read),
      bias: Float32Array.from({ length: output }, read)
    };
  }
  const model = Object.freeze({ id: meta.id, mode: meta.mode, epoch: meta.epoch, trainingDigest: meta.trainingDigest, parameterCount: count });
  modelParameters.set(model, layers);
  return model;
}
async function loadGraphZip(input) {
  const entries = await readZipFiles(input, { maxBytes: 512 * 1024, maxFiles: 2 });
  if (entries.size !== 2 || !entries.has("model.json") || !entries.has("weights.b64"))
    throw new TypeError("Expected graph intuition metadata and float32 weights");
  const base64 = entries.get("weights.b64");
  if (!/^[A-Za-z0-9+/]+={0,2}$/u.test(base64)) throw new TypeError("Invalid weight encoding");
  return loadGraphModel(entries.get("model.json"), Uint8Array.from(atob(base64), (char) => char.charCodeAt(0)));
}
function project(layer, state, second, third) {
  const result = new Float32Array(layer.output);
  const length = state.length;
  const matrix = layer.weights;
  for (let row = 0; row < layer.output; row++) {
    const start = row * layer.input;
    let value = layer.bias[row];
    for (let i2 = 0; i2 < length; i2++) value += matrix[start + i2] * state[i2];
    if (second) {
      for (let i2 = 0; i2 < length; i2++) value += matrix[start + length + i2] * second[i2];
      for (let i2 = 0; i2 < length; i2++) value += matrix[start + 2 * length + i2] * third[i2];
    }
    result[row] = value;
  }
  return result;
}
var zeros = () => new Float32Array(width);
function add(target, source) {
  for (let i2 = 0; i2 < width; i2++) target[i2] += source[i2];
}
function average(vector, count) {
  if (count > 1) for (let i2 = 0; i2 < width; i2++) vector[i2] /= count;
  return vector;
}
var activation = (vector) => vector.map((value) => Math.tanh(value));
var update = (base, delta) => base.map((value, i2) => value + 0.5 * Math.tanh(delta[i2]));
function graphScores({ goal, candidates, model }) {
  const layers = modelParameters.get(model);
  if (!layers) throw new TypeError("A loaded intuition graph model is required");
  const graph = encodeGraph(goal, candidates, model.mode);
  let c = graph.candidates.map((row) => activation(project(layers.candidate, row)));
  let e = graph.entities.map((row) => activation(project(layers.entity, row)));
  const outputDegree = new Uint16Array(e.length), inputDegree = new Uint16Array(e.length);
  for (let i2 = 0; i2 < c.length; i2++) {
    outputDegree[graph.head[i2]]++;
    for (const at of graph.body[i2]) inputDegree[at]++;
  }
  for (let round = 0; round < rounds; round++) {
    const output = e.map(zeros), input = e.map(zeros);
    const body = c.map(zeros);
    for (let i2 = 0; i2 < c.length; i2++) {
      add(output[graph.head[i2]], c[i2]);
      for (const at of graph.body[i2]) {
        add(input[at], c[i2]);
        add(body[i2], e[at]);
      }
    }
    const next = c.map((row, i2) => update(row, project(
      layers["premise" + round],
      row,
      average(body[i2], graph.body[i2].length),
      e[graph.head[i2]]
    )));
    e = e.map((row, i2) => update(row, project(
      layers["symbol" + round],
      row,
      average(output[i2], outputDegree[i2]),
      average(input[i2], inputDegree[i2])
    )));
    c = next;
  }
  return c.map((row) => project(layers.score, row)[0]);
}
function rankGraphCandidates({ goal, candidates, model, limit = 16 }) {
  if (!Number.isSafeInteger(limit) || limit < 0 || limit > 512) throw new TypeError("Invalid graph rank limit");
  const logits = graphScores({ goal, candidates, model });
  return {
    candidates: candidates.map((candidate, index) => ({ candidate, score: logits[index], index })).sort((a, b) => b.score - a.score || a.index - b.index).slice(0, limit).map(({ candidate, score }, index) => ({ candidate, score, rank: index + 1 })),
    complete: false,
    examined: candidates.length,
    modelId: model.id,
    scope: "supplied-candidate-pool"
  };
}
export {
  graphScores,
  layerShapes,
  loadGraphModel,
  loadGraphZip,
  rankGraphCandidates,
  rounds,
  width
};
