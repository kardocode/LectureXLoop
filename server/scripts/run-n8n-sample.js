require('dotenv').config()
const axios = require('axios')

async function main() {
  const url = process.env.N8N_TEST_WEBHOOK_URL
  const secret = process.env.N8N_SHARED_SECRET
  if (!url || !secret) {
    throw new Error('Set N8N_TEST_WEBHOOK_URL and N8N_SHARED_SECRET in server/.env. The test webhook needs Header Auth with the same secret.')
  }
  const text = 'Retrieval practice is the act of recalling information from memory rather than rereading it. Recalling an idea strengthens later access to it, especially when practice is spaced over time. Spaced practice distributes learning sessions across days instead of placing them all in one sitting. Feedback after retrieval helps learners correct errors and refine what they know. Interleaving mixes related kinds of problems so a learner practices deciding which method applies. These strategies improve durable learning when used with clear goals and accurate feedback.'
  try {
    const response = await axios.post(url, { testMode: true, title: 'Sample: Memory and Retrieval', subject: 'Learning science', text }, {
      headers: { 'x-lectureloop-secret': secret },
      timeout: 180000,
    })
    const result = response.data?.data || response.data
    if (!result?.generated || result.databaseWrite !== false) throw new Error('The test workflow did not confirm a non-persistent sample result.')
    console.log('Sample workflow completed successfully. No MongoDB records were written.')
    console.log(`Generated ${result.flashcards?.length || 0} flashcards and ${result.quizQuestions?.length || 0} MCQs.`)
    console.log(`Summary: ${result.summary}`)
  } catch (error) {
    const message = error.response?.data?.message || error.response?.data?.error?.message || error.message
    console.error(`Sample workflow failed: ${message}`)
    process.exitCode = 1
  }
}

main()
