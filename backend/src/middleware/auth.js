// Checks the login token sent by the website in the "Authorization" header.
import jwt from 'jsonwebtoken'



//(role: patient، secretary، doctor).
export function makeToken(user) {
  return jwt.sign({ id: user.user_id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '8h' })
}

// Use on routes that need a logged-in user. Pass roles to allow only some of them,
// e.g. requireLogin('doctor') for routes only the doctor may use.
export function requireLogin(...roles) {
  return (req, res, next) => {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
      // no token -> 401: not logged in
    if (!token) return res.status(401).json({ error: 'Please log in first' })

      // check the stamp and the time; fake or expired -> 401
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET)
    } catch {
      return res.status(401).json({ error: 'Your session ended, please log in again' })
    }
        // logged in, but this role is not allowed -> 403
    if (roles.length && !roles.includes(req.user.role)) return res.status(403).json({ error: 'You are not allowed to do this' })

        // all good -> go to the route
    next()
  }
}
