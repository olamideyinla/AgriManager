import { describe, it, expect } from 'vitest'
import { scaledDimensions } from '../image'

describe('scaledDimensions (P4 image cap)', () => {
  it('scales a large landscape photo down so the longest edge == maxSize', () => {
    expect(scaledDimensions(4000, 3000, 1024)).toEqual({ width: 1024, height: 768 })
  })

  it('scales a large portrait photo down by its longest (height) edge', () => {
    expect(scaledDimensions(3000, 4000, 1024)).toEqual({ width: 768, height: 1024 })
  })

  it('never upscales an image already smaller than maxSize', () => {
    expect(scaledDimensions(500, 400, 1024)).toEqual({ width: 500, height: 400 })
  })

  it('honours a smaller cap (logo at 256)', () => {
    expect(scaledDimensions(1024, 512, 256)).toEqual({ width: 256, height: 128 })
  })
})
