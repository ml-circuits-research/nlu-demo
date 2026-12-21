// Resolve benchmark paths from this file, independent of the caller's working directory.
import {join} from 'node:path'
export const root=join(import.meta.dirname,'..')
export const caseDir=join(root,'cases')
export const resultDir=join(root,'results')
export const siteDir=join(root,'../../docs')
