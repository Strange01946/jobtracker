import test from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync, strFromU8 } from 'fflate'
import { createApplicationsWorkbook } from '../src/exportExcel.js'

test('workbook contains the selected applications, filter and frozen headers', async () => {
  const blob = await createApplicationsWorkbook([{
    company: '=1+1', role: 'Engineer', jobLink: 'https://example.com/job',
    resumeName: 'cv.pdf', resumeId: 'private/path', applyDate: '2026-12-23',
    status: 'Applied', description: 'Follow up', pinned: true, tags: ['Remote', 'Referral'], archived: true,
  }])
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()))
  const sheet = strFromU8(files['xl/worksheets/sheet1.xml'])
  const strings = strFromU8(files['xl/sharedStrings.xml'])
  assert.match(sheet, /<autoFilter ref="A1:J2"\/>/)
  assert.match(sheet, /state="frozen"/)
  assert.match(sheet, /<c r="E2" s="\d+"><v>\d+<\/v><\/c>/)
  assert.match(strings, /=1\+1/)
  assert.doesNotMatch(sheet, /<f[ >]/)
  assert.match(strings, /cv\.pdf/)
  assert.match(strings, /Remote, Referral/)
  assert.match(strings, /Archived/)
  assert.doesNotMatch(strings, /private\/path/)
})
