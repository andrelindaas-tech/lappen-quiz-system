export const mal = { lengde: 4.1, bredde: 1.8, akselavstand: 2.6, maksHjul: .6 }
// Minste svingradius for bakakselen. Plassen for å svinge inn regnes ut fra den.
export const radius = mal.akselavstand / Math.tan(mal.maksHjul)
