// Read-only model metadata check. No prompt is sent and no generation is requested.
const key = process.env.GEMINI_API_KEY?.trim();
if (!key) { console.error('GEMINI_API_KEY is not set.'); process.exitCode = 1; }
else {
  try {
    const result = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', { headers:{'x-goog-api-key':key}, signal:AbortSignal.timeout(10000),redirect:'error' });
    if (!result.ok) { console.error(`Gemini metadata check failed: HTTP ${result.status}`); process.exitCode=1; }
    else { const data=await result.json(); const available=(data.models??[]).filter(m=>m.supportedGenerationMethods?.includes('generateContent')).map(m=>m.name); console.log('Gemini authentication and model-list request succeeded.'); console.log(available.join('\n') || 'No generateContent models on this page.'); if(data.nextPageToken)console.log('More models may be available.'); }
  } catch { console.error('Gemini metadata check could not reach Google.'); process.exitCode=1; }
}
