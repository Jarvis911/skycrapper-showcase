import { height, type View } from '../model'
import { Elevators, Lobby, Retail } from './LobbyAndElevators'
import { OfficeFloorplate } from './OfficeFloorplate'
import { SkyTerrace } from './SkyTerrace'
import { BasementParking } from './BasementParking'
export function Interior({ view: v }: { view: View }) {
  const f = v.floor,
    cut = v.mode === 'Cutaway'
  return (
    <group key={v.mode+f} name="hallmarkInterior" position-y={height(f)}>
      {cut && (
        <mesh position-y={-0.53} receiveShadow>
          <boxGeometry args={[f > 5 ? 50.5 : 64.5, 0.55, f > 5 ? 40.5 : 52.5]} />
          <meshStandardMaterial color="#33424a" />
        </mesh>
      )}
      {f < 0 ? (
        <BasementParking floor={f} cut={cut} />
      ) : f === 1 ? (
        <Lobby cut={cut} />
      ) : f === 5 ? (
        <SkyTerrace />
      ) : f < 5 ? (
        <Retail cut={cut} />
      ) : (
        <OfficeFloorplate occupants={v.occupants} cut={cut} layout={v.layout} />
      )}
      <Elevators cut={cut} floor={f} />
    </group>
  )
}
