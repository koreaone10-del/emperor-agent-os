#!/usr/bin/env python3
"""Deploy dist/worker.bundle.js via the connected Cloudflare connector.
Free tier only. Bindings: Workers AI + D1 (emperor-agent-os). No secrets here."""
import json, subprocess, pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent
bundle = (root / 'dist/worker.bundle.js').read_text()
code = """async () => {
  const code = %s;
  const metadata = { main_module: "worker.js", compatibility_date: "2026-12-31",
    bindings: [ {type:"ai",name:"AI"}, {type:"d1",name:"DB",id:"51f3c1e7-4111-4011-a069-53163bf7ac1c"} ] };
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], {type:"application/json"}));
  form.append("worker.js", new Blob([code], {type:"application/javascript+module"}), "worker.js");
  const r = await cloudflare.request({method:"PUT", path:`/accounts/${accountId}/workers/scripts/emperor-agent-os`, body:form});
  return {success:r.success, errors:r.errors, id:r.result?.id, modified:r.result?.modified_on};
}""" % json.dumps(bundle)
r = subprocess.run(["/opt/hatch/bin/cloudflare", "execute", "--arguments-json", json.dumps({"code": code})],
                   capture_output=True, text=True, timeout=180)
print(r.stdout[-2000:]); print(r.stderr[-500:], file=sys.stderr)
sys.exit(r.returncode)
