import PocketBase from 'pocketbase'

export const pb = new PocketBase(import.meta.env.VITE_PB_URL || 'http://127.0.0.1:8090')

// Keep auth token fresh across page reloads
pb.autoCancellation(false)
