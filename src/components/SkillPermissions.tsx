import { useEffect, useState } from "react";

export function SkillPermissions({ microphoneAllowed, onMicrophoneChange }: {
  microphoneAllowed: boolean; onMicrophoneChange: (allowed: boolean) => void;
}) {
  const [browser, setBrowser] = useState<Record<"microphone" | "camera", string>>({ microphone: "Unknown", camera: "Unknown" });
  useEffect(() => {
    let live = true;
    const cleanups: (() => void)[] = [];
    for (const name of ["microphone", "camera"] as const) {
      if (!navigator.permissions?.query) continue;
      void navigator.permissions.query({ name: name as PermissionName }).then(status => {
        if (!live) return;
        const update = () => {
          if (live) setBrowser(old => ({ ...old, [name]: status.state }));
        };
        update();
        status.addEventListener("change", update);
        cleanups.push(() => status.removeEventListener("change", update));
      }).catch(() => {});
    }
    return () => { live = false; cleanups.forEach(clean => clean()); };
  }, []);
  return <section className="space-y-3 rounded-2xl border border-white/10 bg-black/40 p-4">
    <h3 className="font-semibold">Local permissions</h3>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="text-sm">Microphone / voice input</p><p className="text-xs text-gray-300">Browser permission: {browser.microphone}</p></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={microphoneAllowed} onChange={event => onMicrophoneChange(event.target.checked)} /> Allow voice input on this device</label>
    </div>
    <p className="text-xs text-gray-400">Enabling voice input does not bypass the browser or Windows permission prompt. Disabling stops voice capture.</p>
    <div className="border-t border-white/10 pt-3">
      <p className="text-sm">Camera</p><p className="text-xs text-gray-300">Browser permission: {browser.camera} · Camera control is not connected in this build.</p>
    </div>
    <div className="border-t border-white/10 pt-3">
      <p className="text-sm">Local desktop tools</p><p className="text-xs text-gray-300">System information, disk information, file search and app launching: local engine authorization required. This workspace cannot grant them.</p>
      <p className="text-xs text-gray-400">Enabling a skill is not permission to execute a device action.</p>
    </div>
  </section>;
}
