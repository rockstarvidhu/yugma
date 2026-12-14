import { Baptism } from "@/templates/baptism/Baptism";
import { BAPTISM_NAME, baptismSoundtrack } from "@/templates/baptism/content";

export const metadata = { title: BAPTISM_NAME + " baptism invitation demo" };
export default function Demo() {
  return (
    <Baptism
      sample
      gestureSoundtrack={baptismSoundtrack.src}
      invitation={{
        babyName: "Grace Loraine",
        baptismChild: "daughter",
        couple: { partnerOne: "Geo", partnerTwo: "Elizabeth" },
        timeZone: "Asia/Kolkata",
        events: [
          {
            id: "baptism",
            title: "Holy Baptism",
            startsAt: "2027-01-04T18:30:00+05:30",
            venue: {
              name: "St. Mary’s Basilica",
              address: "Ernakulam, Kochi, Kerala",
            },
          },
        ],
      }}
    />
  );
}
