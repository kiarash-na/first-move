import type { ZipEntry } from "./zip-guard"

export interface StoredZip {
  zip: Uint8Array<ArrayBuffer>
  /** Where the unpacked data of an entry belongs, inside `zip`. */
  slots: Map<ZipEntry, Uint8Array>
}

const LOCAL_SIZE = 30
const CENTRAL_SIZE = 46
const END_SIZE = 22
/** Names are UTF-8. */
const UTF8 = 0x800

/**
 * An uncompressed ZIP with room for `entries`, to be filled in place. A parser that gets it has
 * nothing left to unpack: the spreadsheet library would start a `Worker` for parts above 512 KB,
 * which Cloudflare does not have. The checksums stay empty, no reader here looks at them.
 */
export function storedZip(entries: readonly ZipEntry[]): StoredZip {
  const names = entries.map((entry) => new TextEncoder().encode(entry.name))
  const sum = (fixed: number, data: boolean) => entries.reduce((total, entry, index) => total + fixed + names[index].byteLength + (data ? entry.uncompressedSize : 0), 0)
  const directory = sum(LOCAL_SIZE, true)
  const directorySize = sum(CENTRAL_SIZE, false)
  const zip = new Uint8Array(directory + directorySize + END_SIZE)
  const view = new DataView(zip.buffer)
  const slots = new Map<ZipEntry, Uint8Array>()
  let local = 0
  let central = directory
  entries.forEach((entry, index) => {
    const name = names[index]
    const size = entry.uncompressedSize
    view.setUint32(local, 0x04034b50, true)
    view.setUint16(local + 6, UTF8, true)
    view.setUint32(local + 18, size, true)
    view.setUint32(local + 22, size, true)
    view.setUint16(local + 26, name.byteLength, true)
    zip.set(name, local + LOCAL_SIZE)

    view.setUint32(central, 0x02014b50, true)
    view.setUint16(central + 8, UTF8, true)
    view.setUint32(central + 20, size, true)
    view.setUint32(central + 24, size, true)
    view.setUint16(central + 28, name.byteLength, true)
    view.setUint32(central + 42, local, true)
    zip.set(name, central + CENTRAL_SIZE)

    const start = local + LOCAL_SIZE + name.byteLength
    slots.set(entry, zip.subarray(start, start + size))
    local = start + size
    central += CENTRAL_SIZE + name.byteLength
  })
  view.setUint32(central, 0x06054b50, true)
  view.setUint16(central + 8, entries.length, true)
  view.setUint16(central + 10, entries.length, true)
  view.setUint32(central + 12, directorySize, true)
  view.setUint32(central + 16, directory, true)
  return { zip, slots }
}
