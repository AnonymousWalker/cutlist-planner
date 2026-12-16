# Sheet cutting

A cutting plan describes how to produce the requested pieces from available sheet material.

## Language

**Panel**

A rectangular piece requested at specific dimensions. A request for three identical pieces represents three panels.
_Avoid_ using “panel” for the uncut material.

**Stock sheet**

One piece of material available to cut into **panels**.

**Kerf**

The width of material removed by a cut.

**Grain direction**

The direction of the grain on a **stock sheet** or the required alignment of that grain on a **panel**. A panel with unrestricted grain can turn a quarter turn without violating a grain requirement.

**Edge trim**

The margin removed from a selected edge of a **stock sheet** before cutting **panels**.

**Offcut**

A piece of material left after cutting the requested **panels**. Material lost to **kerf** is excluded.

**Waste**

The area of used **stock sheets** that does not become requested **panels**. This includes **kerf** and **offcuts**, even when an offcut can be reused.

**Guillotine cut**

A straight cut from one edge of the current piece to its opposite edge. The current piece can be a whole **stock sheet** or a smaller piece produced by an earlier cut.

**Cut sequence**

The ordered cuts that turn a **stock sheet** into **panels** and **offcuts**.

**Layout**

The arrangement and orientation of **panels** on one **stock sheet**.

**Cutting plan**

The set of **layouts** and **cut sequences** for a job. Two cutting plans can produce the same **panels** using different arrangements.

**Unplaced panel**

A requested **panel** missing from a **cutting plan**. If a request calls for five identical panels and the plan includes three, two are unplaced.

**Partial plan**

A **cutting plan** with one or more **unplaced panels**.

**Complete plan**

A **cutting plan** that accounts for every requested **panel** in the required quantity.
