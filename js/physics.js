// physics.js
class PhysicsWorld {
    constructor() {
        this.world = new CANNON.World();
        this.world.gravity.set(0, -9.81, 0); // Earth gravity
        this.world.broadphase = new CANNON.NaiveBroadphase();
        this.world.solver.iterations = 10;
        
        this.objects = []; // physical bodies mapped to meshes
        this.materials = {};
        
        this._setupMaterials();
        this._setupBoundaries();
    }

    _setupMaterials() {
        this.materials.default = new CANNON.Material("default");
        const defaultContactMaterial = new CANNON.ContactMaterial(
            this.materials.default,
            this.materials.default,
            { friction: 0.1, restitution: 0.7 }
        );
        this.world.addContactMaterial(defaultContactMaterial);
    }

    _setupBoundaries() {
        // Floor
        const floorShape = new CANNON.Plane();
        const floorBody = new CANNON.Body({
            mass: 0, // static
            shape: floorShape,
            material: this.materials.default
        });
        floorBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
        floorBody.position.set(0, -5, 0);
        this.world.addBody(floorBody);

        // Ceiling
        const ceilingBody = new CANNON.Body({
            mass: 0,
            shape: floorShape,
            material: this.materials.default
        });
        ceilingBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), Math.PI / 2);
        ceilingBody.position.set(0, 15, 0);
        this.world.addBody(ceilingBody);

        // Walls (Left, Right, Back, Front)
        const wallShape = new CANNON.Plane();
        // Right
        const rightWall = new CANNON.Body({ mass: 0, shape: wallShape, material: this.materials.default });
        rightWall.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), -Math.PI / 2);
        rightWall.position.set(10, 0, 0);
        this.world.addBody(rightWall);
        // Left
        const leftWall = new CANNON.Body({ mass: 0, shape: wallShape, material: this.materials.default });
        leftWall.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), Math.PI / 2);
        leftWall.position.set(-10, 0, 0);
        this.world.addBody(leftWall);
        // Back
        const backWall = new CANNON.Body({ mass: 0, shape: wallShape, material: this.materials.default });
        backWall.position.set(0, 0, -10);
        this.world.addBody(backWall);
        // Front
        const frontWall = new CANNON.Body({ mass: 0, shape: wallShape, material: this.materials.default });
        frontWall.quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), Math.PI);
        frontWall.position.set(0, 0, 10);
        this.world.addBody(frontWall);
    }

    addSphere(radius, position, mass = 1) {
        const shape = new CANNON.Sphere(radius);
        const body = new CANNON.Body({
            mass: mass,
            shape: shape,
            position: new CANNON.Vec3(position.x, position.y, position.z),
            material: this.materials.default
        });
        body.linearDamping = 0.1;
        body.angularDamping = 0.1;
        this.world.addBody(body);
        this.objects.push(body);
        return body;
    }

    addBox(size, position, mass = 1) {
        const shape = new CANNON.Box(new CANNON.Vec3(size.x/2, size.y/2, size.z/2));
        const body = new CANNON.Body({
            mass: mass,
            shape: shape,
            position: new CANNON.Vec3(position.x, position.y, position.z),
            material: this.materials.default
        });
        body.linearDamping = 0.1;
        body.angularDamping = 0.1;
        this.world.addBody(body);
        this.objects.push(body);
        return body;
    }

    addBottle(position, mass = 2) {
        // Base body
        const baseBoxShape = new CANNON.Box(new CANNON.Vec3(0.6, 1, 0.6));
        const baseBody = new CANNON.Body({
            mass: mass,
            shape: baseBoxShape,
            position: new CANNON.Vec3(position.x, position.y - 0.2, position.z),
            material: this.materials.default
        });
        baseBody.linearDamping = 0.1;
        baseBody.angularDamping = 0.1;

        // Cap body
        const capBoxShape = new CANNON.Box(new CANNON.Vec3(0.3, 0.2, 0.3));
        const capBody = new CANNON.Body({
            mass: mass * 0.1,
            shape: capBoxShape,
            position: new CANNON.Vec3(position.x, position.y + 1, position.z),
            material: this.materials.default
        });
        capBody.linearDamping = 0.1;
        capBody.angularDamping = 0.1;

        this.world.addBody(baseBody);
        this.world.addBody(capBody);
        this.objects.push(baseBody, capBody);

        // Link them
        const constraint = new CANNON.LockConstraint(baseBody, capBody);
        this.world.addConstraint(constraint);

        return { baseBody, capBody, constraint };
    }

    removeConstraint(constraint) {
        this.world.removeConstraint(constraint);
    }

    setGravity(y) {
        this.world.gravity.set(0, y, 0);
    }

    step(dt) {
        this.world.step(1 / 60, dt, 3);
    }
}
