export const familyGroups = [
  {
    id: 'self',
    title: 'Về bản thân',
    description: 'Cha, mẹ, vợ hoặc chồng, con, anh chị em ruột',
    relations: ['Cha', 'Mẹ', 'Vợ', 'Chồng', 'Con', 'Anh ruột', 'Chị ruột', 'Em ruột'],
  },
  {
    id: 'spouse',
    title: 'Về bên vợ/chồng',
    description: 'Cha, mẹ, anh chị em ruột',
    relations: ['Cha', 'Mẹ', 'Anh ruột', 'Chị ruột', 'Em ruột'],
  },
]

const relationRank = {
  Cha: 0,
  Mẹ: 1,
  Vợ: 2,
  Chồng: 3,
  Con: 4,
  'Anh ruột': 5,
  'Chị ruột': 6,
  'Em ruột': 7,
}

export function sortFamilyMembers(members) {
  if (!Array.isArray(members)) return []
  return [...members].sort((left, right) => {
    const byRelation = (relationRank[left?.relation] ?? 99) - (relationRank[right?.relation] ?? 99)
    if (byRelation !== 0) return byRelation
    const byYear = (Number(left?.birthYear) || 0) - (Number(right?.birthYear) || 0)
    if (byYear !== 0) return byYear
    return String(left?.fullName ?? '').localeCompare(String(right?.fullName ?? ''), 'vi')
  })
}
