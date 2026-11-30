from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Artisan, User
from ..schemas import LoginRequest, RegisterOut, RegisterRequest, TokenOut, UserOut
from ..security import authenticate, create_access_token, get_current_user, hash_password

router = APIRouter(prefix="/api/auth", tags=["Autenticación"])


@router.post("/login", response_model=TokenOut)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = authenticate(db, data.email, data.password)
    if user is None:
        raise HTTPException(status_code=401, detail="Correo o contraseña incorrectos.")
    return TokenOut(access_token=create_access_token(user))


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.post("/register", response_model=RegisterOut, status_code=201)
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    """Registro público de un taller. Queda pendiente hasta que el administrador lo apruebe."""
    duplicated = HTTPException(status_code=409, detail="Ese correo ya está registrado.")
    if db.query(User).filter(func.lower(User.email) == data.email).first() is not None:
        raise duplicated
    user = User(email=data.email, password_hash=hash_password(data.password), role="artesano")
    try:
        db.add(user)
        db.flush()  # obtiene user.id
        db.add(Artisan(
            user_id=user.id,
            full_name=data.full_name,
            workshop_name=data.workshop_name,
            community=data.community,
            phone_whatsapp=data.phone_whatsapp,
            is_approved=False,
        ))
        db.commit()
    except IntegrityError:  # dos registros simultáneos con el mismo correo
        db.rollback()
        raise duplicated
    return RegisterOut(
        message="Tu taller fue registrado. El administrador lo revisará y, cuando lo apruebe, "
                "aparecerá en el directorio de Vuelo y Tradición."
    )
