export default {
  async fetch(request, env) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders })
    }

    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 })
    }

    try {
      const { text, language } = await request.json()

      if (!text || !language) {
        return new Response(
          JSON.stringify({ error: 'Missing text or language' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const languageNames = {
        english: 'English',
        french: 'French',
        spanish: 'Spanish',
        japanese: 'Japanese',
        persian: 'Persian (Farsi)',
      }

      const targetLanguage = languageNames[language] || language

      const prompt =` You are a professional translator. Detect the language of the following text automatically, then translate it into ${targetLanguage}.
        Return ONLY the translated text, nothing else. No explanations, no notes, no language labels.
         Text to translate: ${text}`

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://pollyglot.pages.dev',
          'X-Title': 'PollyGlot Translation App',
        },
        body: JSON.stringify({
          model: 'openai/gpt-oss-120b:free',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3,
          max_tokens: 1000,
        }),
      })

      const data = await response.json()

      if (!data.choices || !data.choices[0]) {
        return new Response(
          JSON.stringify({ error: 'Translation failed', details: data }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const translation = data.choices[0].message.content.trim()

      return new Response(
        JSON.stringify({ translation }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }  catch (error) {
      return new Response(
        JSON.stringify({ error: 'Translation service error', details: error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }
  }
}