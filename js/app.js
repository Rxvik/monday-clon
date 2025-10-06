//Credenciales de Firebase
const firebaseConfig = {
    apiKey: "AIzaSyD81Q4-BUuWbyf8IO-msYeAQMkdHIsOoE8",
    authDomain: "ruvik-aplicaciones-ad2025.firebaseapp.com",
    projectId: "ruvik-aplicaciones-ad2025",
    storageBucket: "ruvik-aplicaciones-ad2025.firebasestorage.app",
    messagingSenderId: "1039217085569",
    appId: "1:1039217085569:web:54142209ab1ee7ef5d9180",
};

// Inicializar Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

//Elementos del DOM para las tareas
const taskInput = document.getElementById("taskInput");
const addTaskBtn = document.getElementById("addTaskBtn");
//const taskList = document.getElementById("taskList");
const pendingTask = document.getElementById("pendingTask");
const doneTask = document.getElementById("doneTask");

//Elementos nuevos
const assignedInput = document.getElementById("assignedInput");
const statusInput = document.getElementById("statusInput");
const priorityInput = document.getElementById("priorityInput");
const kanbanBoard = document.getElementById("kanbanBoard");
const boardTabs = document.getElementById("boardTabs");

//Referencias al tablero
//const boardTitle = document.getElementById("boardTitle");
const boardList = document.getElementById("boardList");
const boardInput = document.getElementById("boardInput");
const addBoardBtn = document.getElementById("addBoardBtn");

//Botones para Google
const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");
const userInfo = document.getElementById("userInfo");

//Variable global para el id del tablero actual
let currentBoardId = null;
let currentUser = null;
let listeners = {};

//Estados dispinibles de las tareas
const STATUSES = ["Pendiente", "En Progreso", "Bloqueado", "Hecho"];

//Funciones para login y logout con Google
loginBtn.addEventListener("click", async() => {
    const provider = new firebase.auth.GoogleAuthProvider();
    await auth.signInWithPopup(provider);
});

logoutBtn.addEventListener("click", async() => {
    await auth.signOut();
});

//Evento que escucha cuando cambia de estado la autenticación
auth.onAuthStateChanged((user) => {
    console.log('ruvik user ==>', user);
    if (user) {
        currentUser = user;
        userInfo.textContent = user.email;
        loginBtn.style.display = "none";
        logoutBtn.style.display = "block";
        boardInput.disabled = false;
        addBoardBtn.disabled = false;
        boardList.disabled = false;
        loadBoards();
        //loadTasks();
    } else {
        currentUser = null;
        userInfo.textContent = "No Autenticado";
        loginBtn.style.display = "block";
        logoutBtn.style.display = "none";
        boardInput.disabled = true;
        addBoardBtn.disabled = true;
        boardList.disabled = true;
        boardList.innerHTML = "";
        //boardTitle.textContent = "Inicia sesion para ver tus tableros";
        taskInput.disabled = true;
        addTaskBtn.disabled = true;
        pendingTask.innerHTML = "";
        doneTask.innerHTML = "";
    }
});

//Crear Tableros
addBoardBtn.addEventListener("click", async() => {
    const name = boardInput.value.trim();
    if (name && currentUser) {
        await db.collection("boards").add({name, userId: currentUser.uid});
        boardInput.value = "";
    }
});

//Cargar Tableros
const loadBoards = () => {
    db.collection("boards").where('userId', '==', currentUser.uid).onSnapshot((tableros) => {
    boardList.innerHTML = "";
    tableros.forEach((doc) => {
        const board = doc.data();
        const li = document.createElement("li");
        li.classList = "list-group-item list-group-item-action";
        li.textContent = board.name;
        li.onclick = () => openBoard(doc.id, board.name);
        //li.onclick = () => selectBoard(doc.id, board.name);
        boardList.appendChild(li);
    });
});
}

//Abrir la pestaña correspondiente al tablero
const openBoard = (id, name) => {
    currentBoardId = id;
    if (!document.getElementById(`tab-${id}`)) {
        const li = document.createElement("li");
        li.className = "nav-item";
        li.innerHTML = 
        `
        <button class="nav-link" id="tab-${id}" data-id="${id}">${name} ❌ </button>
        `
        boardTabs.appendChild(li);
        li.querySelector('button').addEventListener('click', (e) => {
            if (e.offsetX < e.target.offsetWidth - 20) {
                li.remove();
                if (listeners[id]) {
                    listeners[id]();
            }
            if (boardTabs.children.length > 0) {
                const nextTab = boardTabs.children[0].querySelector('button');
                openBoard(nextTab.dataset.id, nextTab.textContent.replace(' ❌', ''));
            } else {
                resetKanban();
            }
        } else {
            setActiveTab(id);
            }
        });
    }
    setActiveTab(id);
}

//Funcion para activar la pestaña
const setActiveTab = (id) => {
    document.querySelectorAll('#boardTabs .nav-link').forEach((btn)=> btn.classList.remove('active'));
    document.getElementById(`tab-${id}`).classList.add('active');
    currentBoardId = id;
    enableTaskForm();
    renderKanban();
    loadTasks(id);
}

db.collection("boards").onSnapshot((tableros) => {
    boardList.innerHTML = "";
    tableros.forEach((doc) => {
        const board = doc.data();
        const li = document.createElement("li");
        li.classList = "list-group-item list-group-item-action";
        li.textContent = board.name;
        li.onclick = () => selectBoard(doc.id, board.name);
        boardList.appendChild(li);
    });
});

//Seleccionar Tablero
const selectBoard = (id, name) => {
    currentBoardId = id;
    //boardTitle.textContent = `${name}`;
    enableTaskForm();
    renderKanban();
    loadTasks(id);
}

//Funcion para habilitar el formulario de tareas
const enableTaskForm = () => {
    addTaskBtn.disabled = false;
    taskInput.disabled = false;
    assignedInput.disabled = false;
    statusInput.disabled = false;
    priorityInput.disabled = false;
}

//Funcion para deshabilitar el formulario de tareas
const disableTaskForm = () => {
    addTaskBtn.disabled = true;
    taskInput.disabled = true;
    assignedInput.disabled = true;
    statusInput.disabled = true;
    priorityInput.disabled = true;
}

//Helper para color de prioridad y status
const getStatusColor = (status) => {
    switch (status) {
        case "Pendiente":
            return "secondary";
        case "En Progreso":
            return "info";
        case "Bloqueado":
            return "warning";
        case "Hecho":
            return "success";
        default:
            return "dark";
    }
}

const getpriorityColor = (priority) => {
    switch (priority) {
        case "Alta":
            return "danger";
        case "Media":
            return "primary";
        case "Baja":
            return "success";
        default:
            return "secondary";
    }
}

//Evento para clik al boton agregar
addTaskBtn.addEventListener("click", async() => {
    const text = taskInput.value.trim();
    const assigned = assignedInput.value.trim();
    const status = statusInput.value;
    const priority = priorityInput.value;

    if (text && currentBoardId && assigned && currentUser) {
        await db.collection("tasks").add({
            text, 
            assigned,
            status,
            priority,
            done: status === "Hecho",
            boardId: currentBoardId,
            userId: currentUser.uid
        });
        taskInput.value = "";
        assignedInput.value = "";
        statusInput.value = "Pendiente";
        priorityInput.value = "Media";
    } else {
        alert("Por favor selecciona un tablero y escribe una tarea");
    }
});

//Funcion para escuchar en tiempo real la BD
const loadTasks = (boardId) => {
    if (listeners[boardId]) {
        listeners[boardId]();
    }
    
    listeners[boardId] = db.collection("tasks")
    .where('boardId', '==', currentBoardId)
    .where('userId', '==', currentUser.uid)
    .onSnapshot(snapshot => {
        document.querySelectorAll(".kanban-col").forEach(col => col.innerHTML = "");
        snapshot.forEach(doc => {
            const task = doc.data();
            const card = document.createElement("div");
            card.className = "card p-2 kanban-task";
            card.draggable = true;
            card.dataset.taskId = doc.id;
            card.innerHTML = 
            `
            <strong>${task.text}</strong>
            <small>🥷 ${task.assigned}</small>
            <span class="badge bg-${getStatusColor(task.status)}">${task.status}</span>
            <span class="badge bg-${getpriorityColor(task.priority)}">${task.priority}</span>
            <button class="btn btn-sm btn-danger">🗑️</button>
            `
            //Drag Events
            card.addEventListener("dragstart", (e) => {
                e.dataTransfer.setData("taskId", doc.id);
            });
            card.querySelector("button").onclick = () => db.collection("tasks").doc(doc.id).delete();

            const col = document.querySelector(`.kanban-col[data-status='${task.status}']`);
            if (col) {
                col.appendChild(card);
            }
        });
    });
}

//Actualizar estado de tarea
const updateTaskStatus = (taskId, newstatus) => {
    db.collection("tasks").doc(taskId).update({ 
        status: newstatus,
        done: newstatus === "Hecho"
    });
}

//Renderizar Kanban
const renderKanban = () => {
    kanbanBoard.innerHTML = "";
    STATUSES.forEach((status) => {
        const col = document.createElement("div");
        col.className = "col-md-3";
        col.innerHTML = 
        `
        <h5 class="text-center">${status}</h5>
        <div class="kanban-col" style = 'min-height: 300px;' data-status = '${status}'></div>
        `
        kanbanBoard.appendChild(col);

        //Eventos Drag & Drop
        const dropZone = col.querySelector(".kanban-col");
        dropZone.addEventListener("dragover", (e) => {
            e.preventDefault();
            dropZone.classList.add("drag-over");
        });
        dropZone.addEventListener("dragleave", () => {
            dropZone.classList.remove("drag-over");
        });
        dropZone.addEventListener("drop", (e) => {
            e.preventDefault();
            dropZone.classList.remove("drag-over");
            const taskId = e.dataTransfer.getData("taskId");
            updateTaskStatus(taskId, status);
        });
    });
}

//Funcion para limpiar el Kanban
const resetKanban = () => {
    kanbanBoard.innerHTML = 
    `
    <p class="text-center mb-4" text-muted>Selecicona un tablero para comenzar</p>
    `
}